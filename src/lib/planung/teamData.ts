import { now as clockNow } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { berlinDate } from "@/lib/dayplan/time";
import { parseAssignedFloors } from "@/lib/floors";
import { assignFloors } from "@/lib/users/assignFloors";
import { hkPlanBand, loadDay } from "@/lib/autoplan/load";
import { personalShiftEnd } from "@/lib/rooms/orphaned";
import { getSettings } from "@/lib/settings";
import { bandTarget } from "./floorTeam";
import { PLAN_FLOORS, pickDefaultTeam, type SavedTeam, type TeamSelection } from "./team";
import { supervisorBadges, type HouseSupervisor } from "./model";
import { hkPoolWhere } from "@/lib/planung/dayTeamPool";

/**
 * Daten für die Planungstool-Schritte „Team" und „Etagen". Typ/Stufe der Housekeeper sind Beschäftigtendaten:
 * dieses Modul wird nur hinter `requireRole(["supervisor"])` aufgerufen (siehe Allow-List in tests/autoplan/privacy.test.ts)
 * und schreibt sie nie in Logs oder Fehlermeldungen.
 */
const KEY = "planningTeam";

export interface TeamMember { id: string; name: string }
export interface HkMember extends TeamMember {
  kind: string; level: number; target: number; roomsLo: number; roomsHi: number;
  /** F10: Schichtende an diesem Tag („heute bis“, sonst Standard) — `today` = nur für diesen Tag gesetzt. */
  shiftEnd: string | null; shiftEndIsToday: boolean;
}
export interface SupMember extends TeamMember { badge: HouseSupervisor }

export interface TeamState {
  date: string;
  hasPlan: boolean;
  demand: { credits: number; rooms: number };
  members: { hk: HkMember[]; sup: SupMember[]; hm: TeamMember[] };
  selected: TeamSelection;
  source: "today" | "previous" | "default";
  /** Etage → Supervisor-ID (nur Gewählte; sonst leer). */
  floorAssign: Record<number, string | null>;
  /** F11: übrige Zimmermädchen (nicht aktiv) für „Kraft für heute hinzufügen“ — Name + Kennzeichen, kein Typ/Stufe. */
  candidates: { id: string; name: string; inactive: boolean; absent: boolean }[];
}

async function readSaved(): Promise<SavedTeam | null> {
  const row = await prisma.setting.findUnique({ where: { key: KEY } });
  if (!row) return null;
  try {
    const v = JSON.parse(row.value) as Partial<SavedTeam>;
    if (typeof v.date !== "string" || !Array.isArray(v.hk) || !Array.isArray(v.sup) || !Array.isArray(v.hm)) return null;
    return { date: v.date, hk: v.hk.map(String), sup: v.sup.map(String), hm: v.hm.map(String) };
  } catch { return null; }
}

export async function getTeamState(date: string): Promise<TeamState> {
  const settings = await getSettings();
  const [hks, sups, hms] = await Promise.all([
    prisma.user.findMany({ where: await hkPoolWhere(date), orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: "supervisor" }, orderBy: { name: "asc" }, select: { id: true, name: true, assignedFloors: true } }),
    prisma.user.findMany({ where: { role: "houseman" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const day = await loadDay(date);
  const avgCredit = day.rooms.length ? day.rooms.reduce((a, r) => a + r.credits, 0) / day.rooms.length : 1;
  const hk: HkMember[] = hks.map((u) => {
    // Planung L1: Ziel in Zimmern = Obergrenze des Bands je Typ (11 / 7 / 7), Bedarf = Zimmer des Tages;
    // F10: persönliches Schichtende begrenzt das Band (dieselbe Regel wie der Vorschlag, hkPlanBand)
    const pb = hkPlanBand(u, settings, avgCredit, date);
    const band = { lo: pb.roomsLo, hi: pb.roomsHi };
    const isToday = u.shiftEndOn === date && !!u.shiftEndToday;
    return { id: u.id, name: u.name, kind: u.hkType, level: Math.min(3, Math.max(1, u.hkLevel)), target: bandTarget(band), roomsLo: band.lo, roomsHi: band.hi,
      shiftEnd: personalShiftEnd(u, date), shiftEndIsToday: isToday };
  });
  const badges = supervisorBadges(sups);
  const sel = pickDefaultTeam(date, await readSaved(), {
    hk: hk.map((h) => h.id), sup: sups.map((s) => s.id), hm: hms.map((h) => h.id),
    absentToday: hks.filter((u) => u.absentDate === date).map((u) => u.id),
  });

  const floorAssign: Record<number, string | null> = {};
  for (const f of PLAN_FLOORS) floorAssign[f] = null;
  for (const s of sups) {
    if (!sel.selected.sup.includes(s.id)) continue;
    for (const f of parseAssignedFloors(s.assignedFloors)) floorAssign[f] = s.id;
  }
  const others = await prisma.user.findMany({ where: { role: "room_attendant", id: { notIn: hks.map((u) => u.id) } }, select: { id: true, name: true, hkActive: true, absentDate: true, sickDate: true }, orderBy: { name: "asc" } });
  return {
    candidates: others.map((u) => ({ id: u.id, name: u.name, inactive: !u.hkActive, absent: u.absentDate === date || u.sickDate === date })),
    date,
    hasPlan: day.rooms.length > 0,
    demand: { credits: Math.round(day.rooms.reduce((a, r) => a + r.credits, 0) * 10) / 10, rooms: day.rooms.length },
    members: { hk, sup: sups.map((s) => ({ id: s.id, name: s.name, badge: badges[s.id] })), hm: hms },
    selected: sel.selected,
    source: sel.source,
    floorAssign,
  };
}

/** „Heute anwesend" speichern: im Roster (Abwesenheitsdatum der Housekeeper) und als Auswahl für den nächsten Tag. */
export async function saveTeam(date: string, sel: TeamSelection, userId: string) {
  const [hks, sups, hms] = await Promise.all([
    prisma.user.findMany({ where: await hkPoolWhere(date), select: { id: true, absentDate: true, sickDate: true } }),
    prisma.user.findMany({ where: { role: "supervisor" }, select: { id: true } }),
    prisma.user.findMany({ where: { role: "houseman" }, select: { id: true } }),
  ]);
  const inRole = (ids: string[], pool: { id: string }[]) => ids.every((id) => pool.some((p) => p.id === id));
  if (!inRole(sel.hk, hks) || !inRole(sel.sup, sups) || !inRole(sel.hm, hms)) throw new Error("Unbekannte Person in der Auswahl.");

  const chosen = new Set(sel.hk);
  for (const u of hks) {
    if (chosen.has(u.id)) {
      // F4 (H11): heute krank gemeldet → bleibt krank (nur DM/Supervisor nehmen die Krankmeldung aktiv zurück, setAbsent)
      if (u.absentDate === date && u.sickDate !== date) await prisma.user.update({ where: { id: u.id }, data: { absentDate: null } });
    } else if (u.absentDate !== date && (!u.absentDate || u.absentDate < date)) {
      await prisma.user.update({ where: { id: u.id }, data: { absentDate: date } });
    }
  }
  const value = JSON.stringify({ date, hk: sel.hk, sup: sel.sup, hm: sel.hm } satisfies SavedTeam);
  await prisma.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
  await audit({ action: "PLANNING_TEAM_SAVED", userId, meta: { date, hk: sel.hk.length, sup: sel.sup.length, hm: sel.hm.length } });
}

/** Etagenzuweisung in die bestehende Zuweisung (`User.assignedFloors`) schreiben. Jede Etage braucht einen gewählten Supervisor. */
export async function saveFloors(date: string, assign: Record<number, string>, userId: string) {
  const saved = await readSaved();
  if (!saved || saved.date !== date) throw new Error("Bitte zuerst das Team speichern.");
  for (const f of PLAN_FLOORS) {
    if (!assign[f]) throw new Error(`Etage ${f} hat noch keinen Supervisor.`);
    if (!saved.sup.includes(assign[f])) throw new Error("Nur gewählte Supervisoren können Etagen übernehmen.");
  }
  const sups = await prisma.user.findMany({ where: { role: "supervisor" }, select: { id: true, name: true, assignedFloors: true } });
  for (const s of sups) {
    const next = PLAN_FLOORS.filter((f) => assign[f] === s.id) as number[];
    const prev = parseAssignedFloors(s.assignedFloors);
    if (next.join(",") !== prev.join(",")) await assignFloors({ user: { id: s.id, name: s.name }, floors: next, actorId: userId });
  }
}

export const todayBerlin = () => berlinDate(clockNow());

/** F11: eine Person im „Team heute“ des Duty Managers — Rolle, Etagen, Schichtende; `kind` nur für Housekeeper (Beschäftigtendaten). */
export interface DayTeamPerson { id: string; name: string; role: "HK" | "SUP" | "HM"; kind?: string; shiftEnd?: string | null; floors: number[]; rooms?: number }
export interface DayTeamView {
  date: string;
  people: DayTeamPerson[];
  /** Alle übrigen Zimmermädchen (auch nicht aktive und heute abgemeldete) für „Kraft für heute hinzufügen“. */
  candidates: { id: string; name: string; inactive: boolean; absent: boolean }[];
}

/**
 * F11 (V3-A1-10/12): „Team heute“ für Duty Manager/Supervisor — nur die für heute Gewählten (Tagesteam bzw. Vorbelegung);
 * nicht gewählte Supervisoren/Hausmänner gelten als frei und erscheinen nicht. Etage: Supervisor dauerhaft, Hausmann nur am
 * Tag `floorsOn`, Housekeeper = Etagen der heute zugeteilten Zimmer. Nur hinter `requireRole(["supervisor"])` aufrufen.
 */
export async function getDayTeamView(date: string): Promise<DayTeamView> {
  const state = await getTeamState(date);
  const sel = state.selected;
  const [others, rooms] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: [...sel.sup, ...sel.hm] } }, select: { id: true, name: true, role: true, assignedFloors: true, floorsOn: true }, orderBy: { name: "asc" } }),
    prisma.room.findMany({ where: { assignedToId: { in: sel.hk }, assignedOn: date }, select: { assignedToId: true, floor: true } }),
  ]);
  const floorsOf = new Map<string, Set<number>>();
  for (const r of rooms) if (r.assignedToId) floorsOf.set(r.assignedToId, (floorsOf.get(r.assignedToId) ?? new Set()).add(r.floor));
  const count = (id: string) => rooms.filter((r) => r.assignedToId === id).length;
  const people: DayTeamPerson[] = [
    ...others.filter((u) => u.role === "supervisor").map((u) => ({ id: u.id, name: u.name, role: "SUP" as const, floors: parseAssignedFloors(u.assignedFloors) })),
    ...state.members.hk.filter((h) => sel.hk.includes(h.id)).map((h) => ({
      id: h.id, name: h.name, role: "HK" as const, kind: h.kind, shiftEnd: h.shiftEnd, floors: [...(floorsOf.get(h.id) ?? [])].sort(), rooms: count(h.id),
    })),
    ...others.filter((u) => u.role === "houseman").map((u) => ({ id: u.id, name: u.name, role: "HM" as const, floors: u.floorsOn === date ? parseAssignedFloors(u.assignedFloors) : [] })),
  ];
  const all = await prisma.user.findMany({ where: { role: "room_attendant", id: { notIn: sel.hk } }, select: { id: true, name: true, hkActive: true, absentDate: true, sickDate: true }, orderBy: { name: "asc" } });
  return {
    date,
    people,
    candidates: all.map((u) => ({ id: u.id, name: u.name, inactive: !u.hkActive, absent: u.absentDate === date || u.sickDate === date })),
  };
}
