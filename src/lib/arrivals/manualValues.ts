import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { broadcast } from "@/lib/realtime";
import { keyed } from "@/lib/i18n/notificationText";
import { berlinToUtc } from "@/lib/dayplan/time";

/**
 * F11 (Simon 30.11.): Anreise-Werte (ETA, VIP), die Front Office/Duty Manager von Hand gesetzt haben, gegen den Opera-Nachimport.
 *
 * - Handwert wird je Betriebstag und Zimmer gemerkt (`Setting arrivalManual:<Tag>`, nur Zimmer-Id + Wert, keine Gastdaten).
 * - Nachimport mit **gleichem** Wert → Handwert erledigt (Opera hat nachgezogen).
 * - Nachimport mit **anderem** Wert → nie still überschreiben: der Handwert bleibt sichtbar, das System **fragt**, welcher Wert
 *   gilt (Meldung an Front Office + Duty Manager, Karte „Welcher Wert gilt?“ auf /front-office). Entscheidung über `resolve()`.
 * - „Handwert behalten“ merkt sich den Opera-Wert, gegen den entschieden wurde — derselbe Opera-Wert fragt nicht noch einmal,
 *   ein neuer Opera-Wert schon.
 * Reine Regel: `reconcile()` (ohne DB, getestet); DB nur in den übrigen Funktionen.
 */
export type ArrivalField = "eta" | "vip";
export const ARRIVAL_FIELDS: ArrivalField[] = ["eta", "vip"];
type Val = string | boolean | null;

export interface ManualEntry {
  eta?: string | null;
  vip?: boolean;
  /** Opera-Wert, gegen den schon „Handwert behalten“ entschieden wurde. */
  kept?: { eta?: string | null; vip?: boolean };
  /** Offene Frage: Opera meldet etwas anderes als der Handwert. */
  conflict?: { eta?: { opera: string | null; manual: string | null }; vip?: { opera: boolean; manual: boolean } };
}
export type ManualMap = Record<string, ManualEntry>;

const keyOf = (date: string) => `arrivalManual:${date}`;

export async function readManual(date: string): Promise<ManualMap> {
  const row = await prisma.setting.findUnique({ where: { key: keyOf(date) } });
  if (!row) return {};
  try {
    const v = JSON.parse(row.value) as unknown;
    return v && typeof v === "object" ? (v as ManualMap) : {};
  } catch { return {}; }
}
export async function writeManual(date: string, map: ManualMap) {
  for (const [id, e] of Object.entries(map)) {
    const empty = e.eta === undefined && e.vip === undefined;
    if (empty) delete map[id];
  }
  const value = JSON.stringify(map);
  await prisma.setting.upsert({ where: { key: keyOf(date) }, create: { key: keyOf(date), value }, update: { value } });
}

/** Handwert merken (PATCH /api/arrivals/[id]); eine neue Handeingabe beantwortet eine offene Frage zu diesem Feld. */
export async function recordManual(date: string, roomId: string, patch: { eta?: string | null; vip?: boolean }) {
  const fields = ARRIVAL_FIELDS.filter((f) => patch[f] !== undefined);
  if (!fields.length) return;
  const map = await readManual(date);
  const e: ManualEntry = map[roomId] ?? {};
  for (const f of fields) {
    (e as Record<string, unknown>)[f] = patch[f];
    if (e.conflict) delete e.conflict[f];
    if (e.kept) delete e.kept[f];
  }
  map[roomId] = e;
  await writeManual(date, map);
}

export interface ReconcileResult {
  /** Wert, der im Tagesplan stehen soll. */
  value: { eta: string | null; vip: boolean };
  /** Neue offene Fragen (für die Meldung). */
  asked: ArrivalField[];
}

/** Reine Regel: Opera-Wert gegen Handwert eines Zimmers. Ändert `entry` (Handwert erledigt / Frage offen). */
export function reconcile(entry: ManualEntry | undefined, opera: { eta: string | null; vip: boolean }): ReconcileResult {
  const value = { ...opera };
  const asked: ArrivalField[] = [];
  if (!entry) return { value, asked };
  for (const f of ARRIVAL_FIELDS) {
    const manual = entry[f] as Val | undefined;
    if (manual === undefined) continue;
    const o = opera[f] as Val;
    if (o === manual) { // Opera hat nachgezogen → Handwert erledigt
      delete (entry as Record<string, unknown>)[f];
      if (entry.conflict) delete entry.conflict[f];
      if (entry.kept) delete entry.kept[f];
      continue;
    }
    (value as Record<string, Val>)[f] = manual; // bis zur Entscheidung gilt der bewusst gesetzte Handwert
    if (entry.kept && (entry.kept as Record<string, Val>)[f] === o) continue; // schon gegen genau diesen Opera-Wert entschieden
    const prev = entry.conflict?.[f] as { opera: Val } | undefined;
    entry.conflict = { ...entry.conflict, [f]: { opera: o, manual } };
    if (!prev || prev.opera !== o) asked.push(f);
  }
  return { value, asked };
}

/** Offene Fragen des Tages (für /front-office): Zimmer + Feld + beide Werte, keine Gastdaten. */
export async function openConflicts(date: string) {
  const map = await readManual(date);
  const ids = Object.keys(map).filter((id) => map[id].conflict && Object.keys(map[id].conflict!).length);
  if (!ids.length) return [];
  const rooms = new Map((await prisma.room.findMany({ where: { id: { in: ids } }, select: { id: true, number: true, floor: true } })).map((r) => [r.id, r]));
  const out: { roomId: string; number: string; field: ArrivalField; opera: Val; manual: Val }[] = [];
  for (const id of ids) {
    const r = rooms.get(id);
    if (!r) continue;
    for (const f of ARRIVAL_FIELDS) {
      const c = map[id].conflict?.[f] as { opera: Val; manual: Val } | undefined;
      if (c) out.push({ roomId: id, number: r.number, field: f, opera: c.opera, manual: c.manual });
    }
  }
  return out.sort((a, b) => a.number.localeCompare(b.number) || a.field.localeCompare(b.field));
}

/** Nach dem Nachimport: je neuer Frage eine dringende Meldung an Front Office und Duty Manager (nur Zimmer + Feld + Werte). */
export async function askArrivalConflicts(date: string, asked: { roomId: string; number: string; field: ArrivalField; opera: Val; manual: Val }[]) {
  const show = (f: ArrivalField, v: Val) => (f === "vip" ? (v ? "VIP" : "—") : (v as string | null) ?? "—");
  for (const a of asked) {
    const vars = { n: a.number, field: a.field === "eta" ? "ETA" : "VIP", opera: show(a.field, a.opera), manual: show(a.field, a.manual) };
    for (const role of ["front_office", "duty_manager"]) {
      const dedupeKey = `ARRIVAL_VALUE_CONFLICT:${date}:${a.roomId}:${a.field}:${String(a.opera)}:${role}`;
      if (await prisma.notification.findFirst({ where: { dedupeKey }, select: { id: true } })) continue;
      const notification = await prisma.notification.create({ data: {
        type: "ARRIVAL_VALUE_CONFLICT", level: "warning", targetRole: role, roomId: a.roomId, dedupeKey,
        message: `Zimmer ${vars.n}: Opera meldet ${vars.field} ${vars.opera}, von Hand gesetzt ${vars.manual} — welcher Wert gilt?`,
        ...keyed("notify.arrivalValueQuestion", vars),
      } });
      broadcast("notification:new", { notification });
    }
  }
}

export class ConflictError extends Error {
  constructor(public code: "NO_CONFLICT") { super("Für dieses Zimmer ist keine Frage offen."); }
}

/** Entscheidung „Opera“ oder „Handwert“ — schreibt Tagesplan und erwartete Anreise, Logbuch ohne Gastdaten. */
export async function resolveConflict(date: string, roomId: string, field: ArrivalField, choice: "opera" | "manual", userId: string) {
  const map = await readManual(date);
  const e = map[roomId];
  const c = e?.conflict?.[field] as { opera: Val; manual: Val } | undefined;
  if (!e || !c) throw new ConflictError("NO_CONFLICT");
  delete e.conflict![field];
  if (choice === "opera") {
    delete (e as Record<string, unknown>)[field];
    if (e.kept) delete e.kept[field];
  } else {
    e.kept = { ...e.kept, [field]: c.opera } as ManualEntry["kept"];
  }
  await writeManual(date, map);
  const value = choice === "opera" ? c.opera : c.manual;
  await prisma.dayRoomPlan.updateMany({ where: { date, roomId }, data: { [field]: value } });
  const arrivalData = field === "eta" ? { eta: value ? berlinToUtc(date, value as string) : null } : { vip: !!value };
  await prisma.arrival.updateMany({ where: { roomId, status: "EXPECTED" }, data: arrivalData });
  await audit({ action: "ARRIVAL_CONFLICT_RESOLVED", userId, roomId, meta: { date, field, choice } });
  broadcast("room:update", { room: await prisma.room.findUnique({ where: { id: roomId } }) });
  broadcast("arrival:update", {});
  return { field, choice, value };
}
