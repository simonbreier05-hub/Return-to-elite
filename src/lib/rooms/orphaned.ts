import { prisma } from "@/lib/db";
import { berlinToUtc } from "@/lib/dayplan/time";

/**
 * F10 (V3-A1-02/03): „verwaiste“ Zimmer — heute zugeteilt, noch nicht fertig, aber die Kraft arbeitet nicht mehr
 * (krank/abwesend gemeldet oder ihr persönliches Schichtende ist erreicht). Nichts wird gespeichert, alles abgeleitet:
 * sobald der Supervisor umverteilt (oder die Kraft wieder da ist), verschwindet das Kennzeichen von selbst.
 * Keine automatische Umverteilung (Planung L1: Supervisor entscheidet).
 */
export type OrphanReason = "SICK" | "SHIFT_END";

/** Fertig/gesperrt = nicht mehr offen. */
const CLOSED = new Set(["CLEAN", "INSPECTED", "OUT_OF_ORDER", "OUT_OF_SERVICE"]);

export const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface ShiftPerson { shiftEnd?: string | null; shiftEndToday?: string | null; shiftEndOn?: string | null }

/** Persönliches Schichtende „HH:MM“ an `date`: Tages-Abweichung vor Standard; `null` = kein persönliches Ende. */
export function personalShiftEnd(u: ShiftPerson, date: string): string | null {
  if (u.shiftEndOn === date && u.shiftEndToday && HHMM_RE.test(u.shiftEndToday)) return u.shiftEndToday;
  return u.shiftEnd && HHMM_RE.test(u.shiftEnd) ? u.shiftEnd : null;
}

/** Persönliches Schichtende als Zeitpunkt (oder null). */
export function personalShiftEndAt(u: ShiftPerson, date: string): Date | null {
  const e = personalShiftEnd(u, date);
  return e ? berlinToUtc(date, e) : null;
}

export interface OrphanPerson extends ShiftPerson { sickDate?: string | null; absentDate?: string | null }

/** Warum die Zimmer dieser Kraft heute verwaist sind (oder null). Reine Regel, Uhrzeit immer von außen (Simulationsuhr). */
export function orphanReasonFor(u: OrphanPerson, date: string, now: Date): OrphanReason | null {
  if (u.sickDate === date || u.absentDate === date) return "SICK";
  const end = personalShiftEndAt(u, date);
  return end && now >= end ? "SHIFT_END" : null;
}

/** Ist dieses Zimmer verwaist? */
export function isOrphanedRoom(room: { status: string; assignedToId: string | null; assignedOn: string | null }, hk: OrphanPerson | undefined, date: string, now: Date): OrphanReason | null {
  if (!room.assignedToId || room.assignedOn !== date || CLOSED.has(room.status) || !hk) return null;
  return orphanReasonFor(hk, date, now);
}

export interface OrphanedRoom { roomId: string; number: string; floor: number; hkId: string; hkName: string; reason: OrphanReason }

/** Alle heute verwaisten Zimmer (eine Abfrage für Ticker, Listen und Zimmerfenster). */
export async function loadOrphanedRooms(date: string, now: Date): Promise<OrphanedRoom[]> {
  const rooms = await prisma.room.findMany({
    where: { assignedOn: date, assignedToId: { not: null }, status: { notIn: [...CLOSED] } },
    select: { id: true, number: true, floor: true, status: true, assignedToId: true, assignedOn: true },
  });
  if (!rooms.length) return [];
  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set(rooms.map((r) => r.assignedToId!))] } },
    select: { id: true, name: true, sickDate: true, absentDate: true, shiftEnd: true, shiftEndToday: true, shiftEndOn: true },
  });
  const by = new Map(users.map((u) => [u.id, u]));
  const out: OrphanedRoom[] = [];
  for (const r of rooms) {
    const u = by.get(r.assignedToId!);
    const reason = isOrphanedRoom(r, u, date, now);
    if (reason && u) out.push({ roomId: r.id, number: r.number, floor: r.floor, hkId: u.id, hkName: u.name, reason });
  }
  return out.sort((a, b) => a.number.localeCompare(b.number, "de", { numeric: true }));
}

/** Zimmer-Id → Grund, für Antworten an Supervisor/DM. */
export async function orphanedMap(date: string, now: Date): Promise<Map<string, OrphanReason>> {
  return new Map((await loadOrphanedRooms(date, now)).map((o) => [o.roomId, o.reason]));
}
