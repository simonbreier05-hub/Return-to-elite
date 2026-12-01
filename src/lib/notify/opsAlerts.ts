import { prisma } from "@/lib/db";
import { broadcast } from "@/lib/realtime";
import { keyed } from "@/lib/i18n/notificationText";
import type { TKey } from "@/lib/i18n/translations";
import { parseAssignedFloors } from "@/lib/floors";
import { berlinDate, berlinHHMM, berlinToUtc } from "@/lib/dayplan/time";
import { notifyFloorLeads } from "@/lib/rooms/notifyLeads";
import { notifyHousekeeperOfRoomChange } from "@/lib/rooms/notifyRoomChange";
import { loadOrphanedRooms, personalShiftEndAt } from "@/lib/rooms/orphaned";
import { audit } from "@/lib/audit";
import type { SettingsShape } from "@/lib/domain";
import { loadActivePauses } from "@/lib/dm/attentionData";
import { minutesBetween, pauseStage } from "@/lib/dm/attention";

/**
 * F10 „Eskalation & verwaiste Zimmer“ (Simulation v3, Tag 1). Läuft jede Minute im Ticker (`runEscalations`).
 * Zeit kommt immer von außen (`now` = Simulationsuhr), Meldungen nur mit Zimmernummern/Etagen — nie Gastnamen.
 */

type Target = { targetRole: string; targetUserId: string | null };

async function send(t: Target, data: { type: string; level: "info" | "warning" | "critical"; roomId?: string | null; message: string; key: TKey; vars: Record<string, string | number>; dedupeKey: string }): Promise<number> {
  if (await prisma.notification.findFirst({ where: { dedupeKey: data.dedupeKey }, select: { id: true } })) return 0;
  const notification = await prisma.notification.create({
    data: { type: data.type, level: data.level, ...t, roomId: data.roomId ?? null, message: data.message, ...keyed(data.key, data.vars), dedupeKey: data.dedupeKey },
  });
  broadcast("notification:new", { notification });
  return 1;
}

/** Supervisoren je Etage. Etagen ohne Supervisor landen bei `null` (= Rolle Supervisor, damit nichts verloren geht). */
export async function groupBySupervisor<T extends { floor: number }>(items: T[]): Promise<{ supId: string | null; supName: string | null; items: T[] }[]> {
  const sups = (await prisma.user.findMany({ where: { role: "supervisor" }, select: { id: true, name: true, assignedFloors: true }, orderBy: { name: "asc" } }))
    .map((s) => ({ ...s, floors: parseAssignedFloors(s.assignedFloors) }));
  const groups = new Map<string | null, { supId: string | null; supName: string | null; items: T[] }>();
  for (const it of items) {
    const own = sups.filter((s) => s.floors.includes(it.floor));
    for (const s of own.length ? own : [null]) {
      const k = s?.id ?? null;
      if (!groups.has(k)) groups.set(k, { supId: k, supName: s?.name ?? null, items: [] });
      groups.get(k)!.items.push(it);
    }
  }
  return [...groups.values()];
}

const targetOf = (supId: string | null): Target => ({ targetRole: "supervisor", targetUserId: supId });
const floorsText = (items: { floor: number }[]) => [...new Set(items.map((i) => i.floor))].sort((a, b) => a - b).join(", ");
const roomsText = (items: { number: string }[]) => items.map((i) => i.number).join(", ");

/**
 * V3-A1-01: „Anreise gefährdet“ wiederholt (alle `etaRepeatMinutes`) an den Supervisor der Etage, solange das Zimmer nicht
 * freigegeben ist; VIP schon dann auch an den DM. Ab der ETA zusätzlich „Anreise überfällig“ dringend an den DM (gleiches
 * Intervall). Mit der Freigabe (INSPECTED) oder dem Check-in endet die Wiederholung von selbst.
 */
export async function escalateArrivals(now: Date, s: SettingsShape): Promise<string[]> {
  const created: string[] = [];
  const date = berlinDate(now);
  const every = Math.max(1, s.etaRepeatMinutes) * 60_000;
  const arrivals = await prisma.arrival.findMany({
    where: { status: "EXPECTED", eta: { lte: new Date(now.getTime() + s.etaWarningMinutes * 60_000), gte: berlinToUtc(date, "00:00") } },
    select: { id: true, roomId: true, eta: true, vip: true, room: { select: { number: true, floor: true, status: true } } },
  });
  for (const a of arrivals) {
    if (!a.eta || a.room.status === "INSPECTED") continue;
    const minutes = Math.round((a.eta.getTime() - now.getTime()) / 60_000);
    const since = a.eta.getTime() - s.etaWarningMinutes * 60_000;
    const stage = Math.max(0, Math.floor((now.getTime() - since) / every));
    const n = await notifyFloorLeads({
      roomId: a.roomId, type: "ETA_AT_RISK", level: minutes <= 0 ? "critical" : "warning", now,
      message: `Zimmer ${a.room.number}: ${a.vip ? "VIP-" : ""}Anreise ${minutes <= 0 ? "überfällig" : `in ${minutes} Min.`}, Zimmer noch ${a.room.status}, nicht freigegeben.`,
      key: minutes <= 0 ? "notify.etaPassed" : "notify.etaSoon",
      vars: minutes <= 0 ? { n: a.room.number, statusKey: `status.${a.room.status}` } : { n: a.room.number, min: minutes, statusKey: `status.${a.room.status}` },
      // abschließender Doppelpunkt: notifyLeads prüft per startsWith — Stufe 1 darf nicht Stufe 10 verdecken
      dedupeKey: `ETA_AT_RISK:${a.id}:${stage}:`,
      dmCopy: a.vip && minutes > 0, // VIP: DM schon bei „gefährdet“; ab ETA bekommt er unten „überfällig“
    });
    if (n) created.push("ETA_AT_RISK");
    if (now >= a.eta) {
      const overdueStage = Math.floor((now.getTime() - a.eta.getTime()) / every);
      const sups = (await groupBySupervisor([{ floor: a.room.floor }])).map((g) => g.supName).filter(Boolean).join(", ") || "—";
      const eta = berlinHHMM(a.eta);
      const vars = { n: a.room.number, eta, floor: a.room.floor, sup: sups };
      if (await send({ targetRole: "duty_manager", targetUserId: null }, {
        type: "ETA_OVERDUE", level: "critical", roomId: a.roomId, key: "notify.etaOverdue", vars,
        message: `Anreise überfällig: Zimmer ${a.room.number} · ETA ${eta} · Etage ${a.room.floor} · Supervisor ${sups}`,
        dedupeKey: `ETA_OVERDUE:${a.id}:${overdueStage}`,
      })) created.push("ETA_OVERDUE");
    }
  }
  return created;
}

/**
 * V3-A1-09: Freigabe-Rückstau je Supervisor (seine Etagen) statt hausweit, höchstens alle 30 Min. Liegt ein Zimmer mit
 * heutiger Anreise im Rückstau, bekommt auch der DM eine Meldung.
 */
export async function escalateBacklog(now: Date, s: SettingsShape): Promise<string[]> {
  const created: string[] = [];
  if (Number(berlinHHMM(now).slice(0, 2)) < s.workStartHour) return created;
  const clean = await prisma.room.findMany({ where: { status: "CLEAN", active: true }, select: { id: true, number: true, floor: true }, orderBy: { number: "asc" } });
  if (clean.length < s.releaseQueueBacklogThreshold) return created;
  const dayStart = berlinToUtc(berlinDate(now), "00:00");
  const arrivalRooms = new Set((await prisma.arrival.findMany({
    where: { status: "EXPECTED", roomId: { in: clean.map((r) => r.id) }, OR: [{ eta: { gte: dayStart } }, { eta: null, createdAt: { gte: dayStart } }] },
    select: { roomId: true },
  })).map((a) => a.roomId));
  const bucket = Math.floor(now.getTime() / (30 * 60_000));
  // DM-Meldung einmal für alle Gruppen über der Schwelle (eine Etage mit zwei Supervisoren erschiene sonst doppelt)
  const dmItems = new Map<string, { id: string; number: string; floor: number }>();
  for (const g of await groupBySupervisor(clean)) {
    if (g.items.length < s.releaseQueueBacklogThreshold) continue;
    const vars = { n: g.items.length, floors: floorsText(g.items) };
    if (await send(targetOf(g.supId), {
      type: "RELEASE_QUEUE_BACKLOG", level: "warning", key: "notify.releaseBacklogFloors", vars,
      message: `${g.items.length} Zimmer auf Etage ${vars.floors} sind gereinigt und warten auf die Freigabe.`,
      dedupeKey: `RELEASE_QUEUE_BACKLOG:${bucket}:${g.supId ?? "-"}`,
    })) created.push("RELEASE_QUEUE_BACKLOG");
    if (g.items.some((r) => arrivalRooms.has(r.id))) for (const r of g.items) dmItems.set(r.id, r);
  }
  const all = [...dmItems.values()].sort((a, b) => a.number.localeCompare(b.number, "de", { numeric: true }));
  const arr = all.filter((r) => arrivalRooms.has(r.id));
  if (arr.length) {
    const vars = { n: all.length, floors: floorsText(all), rooms: roomsText(arr) };
    if (await send({ targetRole: "duty_manager", targetUserId: null }, {
      type: "RELEASE_QUEUE_BACKLOG", level: "warning", key: "notify.releaseBacklogArrival", vars,
      message: `${all.length} Zimmer auf Etage ${vars.floors} warten auf die Freigabe — Anreise-Zimmer dabei: ${vars.rooms}.`,
      dedupeKey: `RELEASE_QUEUE_BACKLOG:${bucket}:DM`,
    })) created.push("RELEASE_QUEUE_BACKLOG");
  }
  return created;
}

/** Letzte Meldung (Simulationsuhr) mit diesem Präfix — Schlüssel endet auf `:<ms>`; dazu ihre Zimmernummern (`messageVars.rooms`). */
async function lastStamp(prefix: string): Promise<{ ts: number; rooms: Set<string> } | null> {
  const rows = await prisma.notification.findMany({ where: { dedupeKey: { startsWith: prefix } }, select: { dedupeKey: true, messageVars: true } });
  let best: { ts: number; rooms: Set<string> } | null = null;
  for (const r of rows) {
    const ts = Number(r.dedupeKey!.slice(prefix.length));
    if (!Number.isFinite(ts) || (best && best.ts >= ts)) continue;
    let rooms: unknown = "";
    try { rooms = (JSON.parse(r.messageVars ?? "{}") as { rooms?: unknown }).rooms; } catch { /* alte Zeile ohne Werte */ }
    best = { ts, rooms: new Set(String(rooms ?? "").split(",").map((x) => x.trim()).filter(Boolean)) };
  }
  return best;
}

/**
 * V3-A1-02/03: verwaiste Zimmer (Kraft krank/abgemeldet oder nach ihrem Schichtende) → Supervisor der Etage, sofort und
 * dann alle `orphanReminderMinutes`, bis alle umverteilt sind. Keine automatische Umverteilung.
 */
export async function remindOrphaned(now: Date, s: SettingsShape): Promise<string[]> {
  const created: string[] = [];
  const date = berlinDate(now);
  const orphaned = await loadOrphanedRooms(date, now);
  if (!orphaned.length) return created;
  const every = Math.max(1, s.orphanReminderMinutes) * 60_000;
  for (const g of await groupBySupervisor(orphaned)) {
    const prefix = `ROOMS_ORPHANED:${date}:${g.supId ?? "-"}:`;
    const last = await lastStamp(prefix);
    // neu verwaistes Zimmer (nicht in der letzten Erinnerung) → sofort, sonst erst nach dem Intervall
    const grown = !!last && g.items.some((o) => !last.rooms.has(o.number));
    if (last && !grown && now.getTime() - last.ts < every) continue;
    const names = [...new Set(g.items.map((o) => o.hkName))].join(", ");
    const vars = { n: g.items.length, rooms: roomsText(g.items), names };
    if (await send(targetOf(g.supId), {
      type: "ROOMS_ORPHANED", level: "warning", key: "notify.roomsOrphaned", vars,
      message: `${g.items.length} verwaiste Zimmer (${names} arbeitet nicht mehr): ${vars.rooms} — bitte umverteilen.`,
      dedupeKey: `${prefix}${now.getTime()}`,
    })) created.push("ROOMS_ORPHANED");
  }
  return created;
}

/** V3-A1-03: `shiftEndWarnMinutes` vor dem persönlichen Schichtende: offene Zimmer der Kraft an den Supervisor der Etage (einmal). */
export async function warnShiftEnd(now: Date, s: SettingsShape): Promise<string[]> {
  const created: string[] = [];
  const date = berlinDate(now);
  const people = await prisma.user.findMany({
    where: { role: "room_attendant", OR: [{ shiftEnd: { not: null } }, { shiftEndOn: date }] },
    select: { id: true, name: true, shiftEnd: true, shiftEndToday: true, shiftEndOn: true, sickDate: true, absentDate: true },
  });
  for (const u of people) {
    if (u.sickDate === date || u.absentDate === date) continue;
    const end = personalShiftEndAt(u, date);
    if (!end || now >= end || now.getTime() < end.getTime() - s.shiftEndWarnMinutes * 60_000) continue;
    const open = await prisma.room.findMany({
      where: { assignedToId: u.id, assignedOn: date, status: { notIn: ["CLEAN", "INSPECTED", "OUT_OF_ORDER", "OUT_OF_SERVICE"] } },
      select: { id: true, number: true, floor: true }, orderBy: { number: "asc" },
    });
    if (!open.length) continue;
    const at = berlinHHMM(end);
    for (const g of await groupBySupervisor(open)) {
      const vars = { name: u.name, time: at, n: g.items.length, rooms: roomsText(g.items) };
      if (await send(targetOf(g.supId), {
        type: "SHIFT_END_SOON", level: "warning", key: "notify.shiftEndSoon", vars,
        message: `${u.name} hat um ${at} Schichtende — noch ${g.items.length} Zimmer offen: ${vars.rooms}.`,
        dedupeKey: `SHIFT_END_SOON:${date}:${u.id}:${g.supId ?? "-"}`,
      })) created.push("SHIFT_END_SOON");
    }
  }
  return created;
}

/**
 * Ende eines Gast-DND-Fensters (Annahme, siehe docs): TWO_HOURS = 2 Stunden ab Wunsch; MORNING = bis 12:00 (Berlin) des
 * Tages (nach 12:00 gewünscht: bis 12:00 des Folgetags); NOW und UNTIL_FURTHER enden nicht von selbst.
 * Beginn = `detail.since` (Simulationsuhr), ältere Wünsche ohne `since`: `createdAt`.
 */
export function dndWindowEnd(window: string | undefined, since: Date): Date | null {
  if (window === "TWO_HOURS") return new Date(since.getTime() + 2 * 3_600_000);
  if (window === "MORNING") {
    const day = berlinDate(since);
    const noon = berlinToUtc(day, "12:00");
    if (since < noon) return noon;
    return berlinToUtc(berlinDate(new Date(noon.getTime() + 24 * 3_600_000)), "12:00");
  }
  return null;
}

/** V3-A1-06: abgelaufene Gast-DND-Wünsche schließen (DONE) → Zimmer wieder bearbeitbar; kurze Meldung an HK + Supervisor. */
export async function expireGuestDnd(now: Date): Promise<string[]> {
  const created: string[] = [];
  const open = await prisma.guestRequest.findMany({
    where: { kind: "DND", status: { in: ["RECEIVED", "IN_PROGRESS"] } },
    select: { id: true, roomId: true, detail: true, createdAt: true, room: { select: { number: true, floor: true } } },
  });
  for (const r of open) {
    let d: { window?: string; since?: string } = {};
    try { d = JSON.parse(r.detail ?? "{}"); } catch { /* altes Format: kein Fenster */ }
    const since = d.since && !Number.isNaN(Date.parse(d.since)) ? new Date(d.since) : r.createdAt;
    const end = dndWindowEnd(d.window, since);
    if (!end || now < end) continue;
    const { count } = await prisma.guestRequest.updateMany({ where: { id: r.id, status: { in: ["RECEIVED", "IN_PROGRESS"] } }, data: { status: "DONE" } });
    if (!count) continue;
    await audit({ action: "GUEST_DND_EXPIRED", roomId: r.roomId, meta: { window: d.window ?? null } }).catch(() => undefined);
    broadcast("guestrequest:update", { guestRequest: { id: r.id, roomId: r.roomId, kind: "DND", status: "DONE" } });
    const hk = await notifyHousekeeperOfRoomChange({ roomId: r.roomId, kind: "DND_ENDED", now });
    for (const g of await groupBySupervisor([{ floor: r.room.floor }])) {
      await send(targetOf(g.supId), {
        type: "DND_EXPIRED", level: "info", roomId: r.roomId, key: "notify.dndExpired", vars: { n: r.room.number, floor: r.room.floor },
        message: `Zimmer ${r.room.number} (Etage ${r.room.floor}): „Bitte nicht stören“ abgelaufen — Zimmer kann wieder gereinigt werden.`,
        dedupeKey: `DND_EXPIRED:${r.id}:${g.supId ?? "-"}`,
      });
    }
    // F12b (Simon 3): auch der Duty Manager erfährt das Ende eines Gast-DND
    await send({ targetRole: "duty_manager", targetUserId: null }, {
      type: "DND_EXPIRED", level: "info", roomId: r.roomId, key: "notify.dndExpired", vars: { n: r.room.number, floor: r.room.floor },
      message: `Zimmer ${r.room.number} (Etage ${r.room.floor}): „Bitte nicht stören“ abgelaufen — Zimmer kann wieder gereinigt werden.`,
      dedupeKey: `DND_EXPIRED:${r.id}:dm`,
    });
    created.push("DND_EXPIRED");
    void hk;
  }
  return created;
}

/**
 * F12 (V3-A1-08): Pause über der Soll-Länge (`pauseTargetMinutes`) → Supervisor der Etage (Pausen ohne Zimmer: Rolle
 * Supervisor); ab Soll + 15 Min. zusätzlich dringend an den DM. Einmal je Pause und Stufe; Name der Kraft nur an Leitungen.
 */
export async function escalatePauses(now: Date, s: SettingsShape): Promise<string[]> {
  const created: string[] = [];
  const due = (await loadActivePauses())
    .map((p) => ({ ...p, min: minutesBetween(p.since, now) }))
    .filter((p) => pauseStage(p.min, s.pauseTargetMinutes) !== "none");
  if (!due.length) return created;
  const withFloor = due.map((p) => ({ ...p, floor: p.floor ?? -1 }));
  for (const g of await groupBySupervisor(withFloor)) {
    for (const p of g.items) {
      const since = berlinHHMM(p.since);
      const vars = { name: p.name, since, min: p.min, n: p.number ?? "—" };
      const message = `${p.name} pausiert seit ${since} (${p.min} Min.)${p.number ? ` — Zimmer ${p.number}` : ""}.`;
      if (await send(targetOf(g.supId), { type: "PAUSE_OVERDUE", level: "warning", roomId: p.roomId, message, key: "notify.pauseOverdue", vars, dedupeKey: `PAUSE_OVERDUE:${p.id}:SUP:${g.supId ?? "role"}` })) created.push("PAUSE_OVERDUE");
    }
  }
  for (const p of due) {
    if (pauseStage(p.min, s.pauseTargetMinutes) !== "dm") continue;
    const since = berlinHHMM(p.since);
    const message = `${p.name} pausiert seit ${since} (${p.min} Min.)${p.number ? ` — Zimmer ${p.number}` : ""}.`;
    if (await send({ targetRole: "duty_manager", targetUserId: null }, { type: "PAUSE_OVERDUE", level: "critical", roomId: p.roomId, message, key: "notify.pauseOverdue", vars: { name: p.name, since, min: p.min, n: p.number ?? "—" }, dedupeKey: `PAUSE_OVERDUE:${p.id}:DM` })) created.push("PAUSE_OVERDUE");
  }
  return created;
}
