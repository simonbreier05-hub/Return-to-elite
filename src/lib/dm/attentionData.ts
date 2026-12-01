import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { FLOORS } from "@/lib/domain";
import { parseAssignedFloors } from "@/lib/floors";
import { berlinDate, berlinToUtc } from "@/lib/dayplan/time";
import { hubDay } from "@/lib/dayplan/hubDay";
import { getDayNumbers } from "@/lib/dayplan/dayNumbersData";
import { isDoneStatus, isToClean } from "@/lib/dayplan/dayNumbers";
import { loadOrphanedRooms } from "@/lib/rooms/orphaned";
import { getDayTeamView } from "@/lib/planung/teamData";
import { shortGuestName } from "@/lib/lists/guestName";
import { attentionItems, planDelay, type AttentionPayload, type DndInfo, type ForwardTarget, type PauseInfo, type SupervisorCard, type SupervisorCardHk } from "./attention";

/** Aktive Pausen (WorkPause ohne Ende) mit Person und Zimmer — auch für die Pausen-Eskalation im Ticker. */
export async function loadActivePauses(): Promise<PauseInfo[]> {
  const rows = await prisma.workPause.findMany({ where: { resumedAt: null }, orderBy: { pausedAt: "asc" } });
  if (!rows.length) return [];
  const [users, rooms] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.pausedById))] } }, select: { id: true, name: true } }),
    prisma.room.findMany({ where: { id: { in: rows.flatMap((r) => (r.roomId ? [r.roomId] : [])) } }, select: { id: true, number: true, floor: true } }),
  ]);
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const roomOf = new Map(rooms.map((r) => [r.id, r]));
  return rows.map((p) => {
    const r = p.roomId ? roomOf.get(p.roomId) : undefined;
    return { id: p.id, userId: p.pausedById, name: nameOf.get(p.pausedById) ?? "—", since: p.pausedAt, reason: p.reason, roomId: r?.id ?? null, number: r?.number ?? null, floor: r?.floor ?? null };
  });
}

/** Wer hat DND gesetzt und seit wann: Gast = offener Wunsch (Beginn aus `detail.since`), Personal = letzter Statuswechsel → BLOCKED. */
async function loadDnd(): Promise<DndInfo[]> {
  const [guest, staffRooms] = await Promise.all([
    prisma.guestRequest.findMany({ where: { kind: "DND", status: { in: ["RECEIVED", "IN_PROGRESS"] } }, select: { roomId: true, createdAt: true, detail: true, room: { select: { number: true, floor: true } } } }),
    prisma.room.findMany({ where: { status: "BLOCKED", blockReason: "DND", active: true }, select: { id: true, number: true, floor: true, statusSince: true } }),
  ]);
  const logs = staffRooms.length
    ? await prisma.auditLog.findMany({ where: { roomId: { in: staffRooms.map((r) => r.id) }, action: "STATUS_CHANGE", toStatus: "BLOCKED" }, orderBy: { createdAt: "desc" }, select: { roomId: true, user: { select: { name: true } } } })
    : [];
  const staffBy = new Map<string, string | null>();
  for (const l of logs) if (l.roomId && !staffBy.has(l.roomId)) staffBy.set(l.roomId, l.user?.name ?? null);
  const out = new Map<string, DndInfo>();
  for (const g of guest) {
    let since = g.createdAt.toISOString();
    try { const d = JSON.parse(g.detail ?? "{}"); if (typeof d.since === "string") since = d.since; } catch { /* altes Format */ }
    out.set(g.roomId, { roomId: g.roomId, number: g.room.number, floor: g.room.floor, source: "GUEST", setBy: null, since });
  }
  for (const r of staffRooms) {
    const prev = out.get(r.id);
    out.set(r.id, { roomId: r.id, number: r.number, floor: r.floor, source: prev ? "BOTH" : "STAFF", setBy: staffBy.get(r.id) ?? null, since: prev?.since ?? r.statusSince.toISOString() });
  }
  return [...out.values()].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
}

/**
 * F12: alles für „Braucht Aufmerksamkeit“, DND-Kachel, Pausen je Person und Supervisor-Karten in einer Abfrage-Runde.
 * Nur hinter `requireRole(["supervisor"])` (Supervisor-Karten) bzw. Duty Manager aufrufen.
 */
export async function loadAttention(now: Date): Promise<AttentionPayload> {
  const s = await getSettings();
  const date = berlinDate(now);
  const hub = await hubDay(now);
  const start = berlinToUtc(date, `${String(s.workStartHour).padStart(2, "0")}:00`);
  const end = new Date(start.getTime() + s.shiftMinutes * 60_000);

  const [arrivals, orphaned, requests, pauses, dnd, team, behind, rows] = await Promise.all([
    prisma.arrival.findMany({
      where: { status: "EXPECTED", eta: { not: null, gte: berlinToUtc(date, "00:00"), lte: new Date(now.getTime() + s.etaWarningMinutes * 60_000) } },
      select: { id: true, roomId: true, eta: true, vip: true, guestName: true, source: true, room: { select: { number: true, floor: true, status: true } } },
    }),
    hub.ready ? loadOrphanedRooms(date, now) : Promise.resolve([]),
    prisma.guestRequest.findMany({
      where: { status: { in: ["RECEIVED", "IN_PROGRESS"] }, kind: { not: "DND" } },
      orderBy: { createdAt: "asc" },
      select: { id: true, roomId: true, kind: true, status: true, createdAt: true, room: { select: { number: true, floor: true, assignedToId: true, assignedOn: true } }, assignedTo: { select: { id: true, name: true } } },
    }),
    loadActivePauses(),
    loadDnd(),
    getDayTeamView(date),
    prisma.notification.findFirst({ where: { type: "BEHIND_PLAN", createdAt: { gte: new Date(now.getTime() - 65 * 60_000), lte: now } }, orderBy: { createdAt: "desc" }, select: { createdAt: true, messageVars: true } }),
    hub.ready ? getDayNumbers(date).then((d) => d.rows) : Promise.resolve([]),
  ]);

  const cleanRooms = await prisma.room.findMany({ where: { status: "CLEAN", active: true }, select: { floor: true } });
  const releaseByFloor = new Map<number, number>();
  for (const r of cleanRooms) releaseByFloor.set(r.floor, (releaseByFloor.get(r.floor) ?? 0) + 1);

  const sups = team.people.filter((p) => p.role === "SUP");
  const covered = new Set(sups.flatMap((p) => p.floors));
  let behindVars: Record<string, string | number> = {};
  try { behindVars = behind?.messageVars ? JSON.parse(behind.messageVars) : {}; } catch { /* ohne Werte */ }

  const items = attentionItems({
    now,
    etaWarningMinutes: s.etaWarningMinutes,
    pauseTargetMinutes: s.pauseTargetMinutes,
    backlogThreshold: s.releaseQueueBacklogThreshold,
    // F12b (Simon 5): Kurzname des Gastes („Herr Dr. Krüger“) — nur in der Anzeige, nie in vars/Meldungen
    arrivals: arrivals.flatMap((a) => (a.eta ? [{ id: a.id, roomId: a.roomId, number: a.room.number, floor: a.room.floor, eta: a.eta, vip: a.vip, roomStatus: a.room.status, guest: shortGuestName(a.guestName, a.source) }] : [])),
    orphaned,
    guestRequests: requests.map((g) => ({ id: g.id, roomId: g.roomId, number: g.room.number, floor: g.room.floor, kind: g.kind, status: g.status, createdAt: g.createdAt, assignedToName: g.assignedTo?.name ?? null })),
    pauses,
    releaseByFloor,
    floorsWithoutSupervisor: hub.ready ? FLOORS.filter((f) => !covered.has(f)) : [],
    // Housekeeper bekommen seit F9-A7 im Etagen-Schritt keine Etage mehr — „ohne Etage“ gilt nur für Supervisor/Hausmann.
    staffWithoutFloor: hub.ready ? team.people.filter((p) => p.role !== "HK" && p.floors.length === 0).map((p) => ({ id: p.id, name: p.name, role: p.role as "SUP" | "HM" })) : [],
    behindPlan: behind ? { at: behind.createdAt, vars: behindVars } : null,
  });

  // Supervisor-Karten: gewählte Supervisoren des Tages; letzte Prüfung = letzter Statuswechsel → INSPECTED von heute.
  const dayStart = berlinToUtc(date, "00:00");
  const inspections = sups.length
    ? await prisma.auditLog.groupBy({ by: ["userId"], where: { userId: { in: sups.map((p) => p.id) }, action: "STATUS_CHANGE", toStatus: "INSPECTED", createdAt: { gte: dayStart, lte: now } }, _max: { createdAt: true } })
    : [];
  const inspectedAll = sups.length
    ? await prisma.auditLog.groupBy({ by: ["userId"], where: { userId: { in: sups.map((p) => p.id) }, action: "STATUS_CHANGE", toStatus: "INSPECTED", createdAt: { gte: dayStart, lte: now } }, _count: { _all: true } })
    : [];
  const inspectedCount = new Map(inspectedAll.map((i) => [i.userId, i._count._all]));
  const lastOf = new Map(inspections.map((i) => [i.userId, i._max.createdAt]));
  const openOrders = sups.length
    ? await prisma.workOrder.findMany({ where: { status: { not: "RESOLVED" } }, select: { defect: { select: { room: { select: { floor: true } } } } } })
    : [];
  const hkName = new Map(team.people.filter((p) => p.role === "HK").map((p) => [p.id, p.name]));
  const pausedSince = new Map<string, Date>();
  for (const p of pauses) if (!pausedSince.has(p.userId)) pausedSince.set(p.userId, p.since);
  const supervisors: SupervisorCard[] = sups.map((p) => {
    const on = rows.filter((r) => r.floor != null && p.floors.includes(r.floor));
    const toClean = on.filter((r) => isToClean(r.kind, r.status));
    return {
      id: p.id, name: p.name, floors: p.floors,
      lastInspection: lastOf.get(p.id)?.toISOString() ?? null,
      openReleases: p.floors.reduce((n, f) => n + (releaseByFloor.get(f) ?? 0), 0),
      delay: planDelay(toClean.length, toClean.filter((r) => isDoneStatus(r.status)).length, start, end, now),
      pausedSince: pausedSince.get(p.id)?.toISOString() ?? null,
      // F12b (Simon 6): genauer Stand der Etagen — dieselben Zählregeln wie die Tageszahlen
      toClean: toClean.length,
      cleaned: toClean.filter((r) => isDoneStatus(r.status)).length,
      inspectedToday: inspectedCount.get(p.id) ?? 0,
      dnd: dnd.filter((d) => p.floors.includes(d.floor)).length,
      openDefects: openOrders.filter((o) => o.defect?.room && p.floors.includes(o.defect.room.floor)).length,
      openRequests: requests.filter((g) => p.floors.includes(g.room.floor)).length,
      housekeepers: hkOnFloors(on, hkName, pausedSince),
    };
  });

  // F12b (Simon 1): Weiterleiten — Tagesteam als Ziele; vorgeschlagen = HK des Zimmers (heute) + Supervisor der Etage
  const forwardTargets: ForwardTarget[] = team.people
    .map((p) => ({ id: p.id, name: p.name, role: p.role }))
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "SUP" ? -1 : b.role === "SUP" ? 1 : a.role.localeCompare(b.role)));
  const suggestedFor = (g: (typeof requests)[number]): string[] => [
    ...(g.room.assignedToId && g.room.assignedOn === date ? [g.room.assignedToId] : []),
    ...sups.filter((p) => p.floors.includes(g.room.floor)).map((p) => p.id),
  ];

  const seen = new Set<string>();
  return {
    now: now.toISOString(),
    items,
    guestRequests: requests.map((g) => ({ id: g.id, roomId: g.roomId, number: g.room.number, floor: g.room.floor, kind: g.kind, status: g.status, createdAt: g.createdAt.toISOString(), assignedTo: g.assignedTo, suggested: suggestedFor(g) })),
    forwardTargets,
    dnd,
    pauses: pauses.filter((p) => (seen.has(p.userId) ? false : (seen.add(p.userId), true))).map((p) => ({ userId: p.userId, name: p.name, since: p.since.toISOString(), reason: p.reason, roomNumber: p.number })),
    supervisors,
    pauseTargetMinutes: s.pauseTargetMinutes,
  };
}

/** F12b: Housekeeperinnen mit heutigen Zimmern auf diesen Zeilen (Etagen eines Supervisors) — Fortschritt, aktuelles Zimmer, Pause. */
function hkOnFloors(
  rows: { number: string; status: string; assignedToId: string | null; assignedToday: boolean }[],
  names: Map<string, string>,
  pausedSince: Map<string, Date>,
): SupervisorCardHk[] {
  const by = new Map<string, SupervisorCardHk>();
  for (const r of rows) {
    if (!r.assignedToId || !r.assignedToday) continue;
    const hk = by.get(r.assignedToId) ?? { id: r.assignedToId, name: names.get(r.assignedToId) ?? "—", total: 0, done: 0, working: null, pausedSince: pausedSince.get(r.assignedToId)?.toISOString() ?? null };
    hk.total++;
    if (isDoneStatus(r.status)) hk.done++;
    if (r.status === "IN_PROGRESS") hk.working = r.number;
    by.set(r.assignedToId, hk);
  }
  return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
}
