import { now as clockNow } from "@/lib/clock";
import { recordRoomTypes } from "@/lib/import/roomTypes";
import { closeDepartedImportStays } from "@/lib/guest/stayArchive";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { broadcast } from "@/lib/realtime";
import { generateOpaqueToken } from "@/lib/guestToken";
import { getPlanningCreditSettings, getSettings } from "@/lib/settings";
import { lateCheckoutFrom, mergedLateCheckout } from "./lateCheckout";
import { salutationKey } from "@/lib/guestGreeting";
import { classifyTraceText } from "@/lib/import/traceClassifier";
import type { ArrivalRow, DepartureRow, GuestName, InHouseRow, ParseIssue, TraceRow } from "@/lib/import/types";
import { createRoomTask } from "@/lib/rooms/createRoomTask";
import { askArrivalConflicts, readManual, reconcile, writeManual } from "@/lib/arrivals/manualValues";
import { notifyListUpdate, type NewTrace, type RoomChange } from "@/lib/rooms/notifyListUpdate";
import { compareWithForecast, deriveDayPlan, type DayCleaningType, type DayFiguresDerived } from "./derive";
import { berlinToUtc } from "./time";
import { planBoardStatus, type StatusMarker } from "./boardStatus";
import { keyed } from "@/lib/i18n/notificationText";

/** F1 (K1, Entscheidung Frage 3): Art „Rest vom Vortag“ — gestern nicht fertig, heute ohne eigenen Grund im Plan. Reinigung wie Abreise. */
export const CARRYOVER = "CARRYOVER";
import { legacyTraceKey, traceKey } from "./traceKey";
import { getTraceDeptMap, TRACE_DEPT_DEFAULTS } from "./traceDept";

const issue = (severity: ParseIssue["severity"], code: string, message: string, room?: string): ParseIssue => ({ severity, code, message, room });
const utcDay = (iso: string) => new Date(`${iso}T00:00:00Z`);
/** "Mrs. Testfrau" — Anrede, Titel, Nachname; nie der volle Name in Stay/Arrival. */
const shortName = (g: GuestName) => [g.salutation, g.title, g.lastName].filter(Boolean).join(" ");

async function appliedRows<T>(type: "DEPARTURES" | "ARRIVALS" | "TRACES" | "INHOUSE", date: string, exact: boolean, acceptedOnly = false) {
  const batch = await prisma.importBatch.findFirst({
    where: { type, status: "APPLIED", ...(exact ? { businessDate: date } : {}), ...(acceptedOnly ? { staleAcceptedAt: { not: null } } : {}) },
    orderBy: { appliedAt: "desc" },
    include: { rows: true },
  });
  if (!batch) return null;
  // Nach der Nachtlöschung (M3) sind die Zeilen weg, der Batch bleibt: nicht mit leeren Listen weiterrechnen.
  if (batch.rowCount > 0 && batch.rows.length === 0) return { batch, rows: [] as T[], purged: true };
  return { batch, rows: batch.rows.map((r) => JSON.parse(r.payload) as T), purged: false };
}

export interface MergeResult {
  date: string;
  figures: DayFiguresDerived;
  issues: ParseIssue[];
  counts: { stays: number; staysNeedingReview: number; traces: number; roomTasks: number; changedAssigned: number };
  /** Zimmernummern, deren Art sich gegenüber dem vorigen Stand geändert hat (neu, anders, entfallen) — für die Hervorhebung im Haus. */
  changedRooms: string[];
}

/**
 * Importierte Listen eines Tages zusammenführen: Aufenthalte (Stay), Traces,
 * Tagesplan (DayRoomPlan). Idempotent; ein Nachimport verändert keine
 * Zuteilungen (Room.assignedToId) — betroffene Zimmer bekommen nur einen Hinweis.
 */
export async function mergeDay(date: string, userId: string): Promise<MergeResult> {
  // Departures des Tages; sonst eine im Planungshub als veraltet bestätigte („Trotzdem verwenden") — nie eine unbestätigte ältere.
  const dep = (await appliedRows<DepartureRow>("DEPARTURES", date, true)) ?? (await appliedRows<DepartureRow>("DEPARTURES", date, false, true));
  if (!dep) throw new Error(`Für den ${date} sind keine Departures übernommen. Bitte zuerst importieren.`);
  if (dep.purged) throw new Error("Die Gastdaten wurden gelöscht (Nachtlöschung). Bitte die Listen neu importieren.");
  const arr = await appliedRows<ArrivalRow>("ARRIVALS", date, false);
  const trc = await appliedRows<TraceRow>("TRACES", date, false);
  // In-House (Tagesbelegung) des Tages, sonst eine als veraltet bestätigte — Quelle aller Bleiber (Departures deckt oft nur wenige Tage ab).
  const ih = (await appliedRows<InHouseRow>("INHOUSE", date, true)) ?? (await appliedRows<InHouseRow>("INHOUSE", date, false, true));
  const issues: ParseIssue[] = [];
  if (ih?.purged) issues.push(issue("WARNING", "INHOUSE_PURGED", "Die In-House-Liste wurde nachts gelöscht — bitte neu importieren, sonst fehlen Bleiber."));
  else if (!ih) issues.push(issue("WARNING", "NO_INHOUSE", "Keine In-House-Liste übernommen — Bleiber mit Abreise nach dem Departures-Zeitraum fehlen im Plan."));
  if (arr?.purged) issues.push(issue("WARNING", "ARRIVALS_PURGED", "Die Arrivals wurden nachts gelöscht — bitte neu importieren."));
  else if (!arr) issues.push(issue("WARNING", "NO_ARRIVALS", "Keine Arrivals übernommen — Anreisen heute fehlen im Plan (Frühanreisen stehen evtl. in den Departures)."));
  else if (arr.batch.businessDate !== date) issues.push(issue("WARNING", "ARRIVALS_OTHER_DAY", `Die Arrivals-Liste gilt für den ${arr.batch.businessDate}, nicht für ${date}. Nur Anreisen vom ${date} werden berücksichtigt.`));

  const rooms = await prisma.room.findMany({ select: { id: true, number: true, floor: true, lastLinenChangeAt: true, assignedToId: true } });
  const roomByNumber = new Map(rooms.map((r) => [r.number, r]));
  const known = <T extends { room: string }>(rows: T[]) => {
    const unknown = [...new Set(rows.filter((r) => !roomByNumber.has(r.room)).map((r) => r.room))];
    if (unknown.length) issues.push(issue("WARNING", "UNKNOWN_ROOM", `Zimmer nicht im Zimmerstamm, übersprungen: ${unknown.sort().join(", ")}.`));
    return rows.filter((r) => roomByNumber.has(r.room));
  };
  const departures = known(dep.rows);
  const arrivals = known(arr?.rows ?? []);
  const inHouse = known((ih?.rows ?? []).filter((r) => r.arrDate && r.depDate)); // unvollständige Zeilen (Altstand) nie mitrechnen

  // Zimmerart aus den Listen (nur Code → Zuordnung aus den Einstellungen; nie geraten)
  const rt = await recordRoomTypes([...departures, ...arrivals, ...inHouse]);
  if (rt.unmapped.length) issues.push(issue("INFO", "ROOM_TYPE_UNMAPPED", `Zimmerarten ohne Zuordnung: ${rt.unmapped.join(", ")} — in den Einstellungen zuordnen.`));

  const settings = await getPlanningCreditSettings();
  const derived = deriveDayPlan({
    date, departures, arrivals, inHouse, linenCycleDays: settings.linenCycleDays,
    lastLinenChange: Object.fromEntries(rooms.map((r) => [r.number, r.lastLinenChangeAt ? r.lastLinenChangeAt.toISOString().slice(0, 10) : null])),
  });
  issues.push(...derived.issues);

  // ── Aufenthalte (Stay): Schlüssel = Zimmer + Anreisedatum ────────────────
  const guestOf = new Map<string, GuestName>();
  for (const r of [...inHouse, ...departures, ...arrivals]) guestOf.set(`${r.room}|${r.arrDate}`, r.guest);
  const seen = new Set<string>();
  const stayIdByKey = new Map<string, string>();
  /** F3: Schlüssel (altes Zimmer|Anreise) von Aufenthalten, die per Zimmerwechsel umgezogen sind. */
  const movedKeys = new Set<string>();
  const now = clockNow();
  for (const s of derived.stays) {
    const room = roomByNumber.get(s.room)!;
    const key = `${s.room}|${s.arrDate}`;
    seen.add(key);
    const from = utcDay(s.arrDate), to = new Date(from.getTime() + 86_400_000);
    let existing = await prisma.stay.findFirst({ where: { roomId: room.id, checkIn: { gte: from, lt: to } } });
    // F3: nach einem Zimmerwechsel führt Opera den Gast evtl. noch im alten Zimmer — den umgezogenen Aufenthalt wiederfinden,
    // nie einen zweiten im alten Zimmer anlegen. Er bleibt im neuen Zimmer; die Zeile des alten Zimmers bleibt unberührt.
    if (!existing) {
      const moved = await prisma.stay.findFirst({ where: { roomChangedFrom: s.room, checkIn: { gte: from, lt: to } }, include: { room: { select: { number: true } } } });
      if (moved) { movedKeys.add(key); seen.add(`${moved.room.number}|${s.arrDate}`); existing = moved; }
    }
    const g = guestOf.get(key);
    const data = {
      guestName: g ? shortName(g) : "—", checkOut: new Date(`${s.depDate}T10:00:00Z`),
      // S1: Begrüßung auf dem Gastbildschirm „Anrede Titel Nachname“ (src/lib/guestGreeting.ts).
      guestSalutation: g ? salutationKey(g.salutation) : null, guestTitle: g?.title ?? null, guestLastName: g?.lastName ?? null,
      // S1: Ein vom Front Office gemeldeter Check-out bleibt bestehen — ein späterer Import setzt ihn nie zurück auf „im Haus“.
      // F9 (A4): ebenso bleibt ein Check-in am Front Office („im Haus“) bestehen, auch wenn Opera den Gast noch als Reservierung führt.
      status: existing?.status === "CHECKED_OUT" ? "CHECKED_OUT" : existing?.status === "IN_HOUSE" ? "IN_HOUSE" : s.status === "CKIN" || s.status === "DUOT" ? "IN_HOUSE" : "EXPECTED",
      adults: s.adults, children: s.children, vip: s.vip, arrivalTime: s.arrTime, resStatus: s.status,
      needsReview: false, lastImportAt: now,
    };
    const stay = existing
      ? await prisma.stay.update({ where: { id: existing.id }, data: existing.source === "IMPORT" ? data : { needsReview: false, lastImportAt: now } })
      : await prisma.stay.create({ data: { ...data, roomId: room.id, checkIn: from, language: "de", stayToken: generateOpaqueToken(), source: "IMPORT" } });
    stayIdByKey.set(key, stay.id);
  }
  // Aufenthalte, die in diesem Stand fehlen: markieren, nie löschen.
  const open = await prisma.stay.findMany({ where: { source: "IMPORT", status: { in: ["EXPECTED", "IN_HOUSE"] }, checkOut: { gte: utcDay(date) } }, include: { room: { select: { number: true } } } });
  const missing = open.filter((s) => !seen.has(`${s.room.number}|${s.checkIn.toISOString().slice(0, 10)}`));
  if (missing.length) {
    await prisma.stay.updateMany({ where: { id: { in: missing.map((s) => s.id) } }, data: { needsReview: true } });
    issues.push(issue("WARNING", "STAY_MISSING", `${missing.length} bekannte Aufenthalt(e) stehen in diesem Stand nicht mehr in den Listen (Zimmer ${missing.map((s) => s.room.number).sort().join(", ")}) — zur Prüfung markiert, nicht gelöscht.`));
  }

  // F7-Nachtrag: Abreise nur über Opera (ohne Check-out-Knopf) — Aufenthalte vor diesem Tag abschließen wie beim Check-out
  // Review (H1): nur mit frischen Listen von heute (nicht „Trotzdem verwenden“, nicht nachts gelöscht) — sonst würde ein
  // verlängerter Gast mit altem Abreisedatum dauerhaft ausgecheckt. Aufenthalte, die heute noch in den Listen stehen, nie.
  const freshLists = !!ih && ih.batch.businessDate === date && !ih.purged && dep.batch.businessDate === date && !dep.purged;
  if (freshLists) {
    try {
      const departed = await closeDepartedImportStays(date, clockNow(), { keep: [...seen].map((k) => k.split("|")) });
      if (departed) issues.push(issue("INFO", "STAYS_CLOSED", `${departed} abgereiste(r) Aufenthalt(e) ohne Check-out-Meldung abgeschlossen (Verlauf archiviert).`));
    } catch (e) {
      console.error("[merge] closeDepartedImportStays:", e instanceof Error ? e.name : "error");
      issues.push(issue("WARNING", "STAYS_CLOSE_FAILED", "Abgereiste Aufenthalte konnten nicht abgeschlossen werden — beim nächsten Import erneut."));
    }
  } else {
    issues.push(issue("INFO", "STAYS_NOT_CLOSED", "Abreisen ohne Check-out-Meldung nicht abgeschlossen: In-House- oder Departures-Liste ist nicht von heute."));
  }

  // ── Tagesplan (DayRoomPlan) ──────────────────────────────────────────────
  const existingPlan = await prisma.dayRoomPlan.findMany({ where: { date }, include: { room: { select: { number: true, assignedToId: true } } } });
  const oldByRoom = new Map(existingPlan.map((p) => [p.room.number, p]));
  const newByRoom = new Map(derived.rooms.map((r) => [r.room, r]));
  let changedAssigned = 0;
  const changedRooms = [...new Set([
    ...derived.rooms.filter((r) => oldByRoom.get(r.room)?.cleaningType !== r.cleaningType).map((r) => r.room),
    ...[...oldByRoom.entries()].filter(([n, o]) => !newByRoom.has(n) && o.cleaningType !== CARRYOVER).map(([n]) => n),
  ])];
  // Geänderte Arten (ohne manuell überschriebene) für die Meldungen an die Betroffenen — nach dem Schreiben, einmal je Person
  const typeChanges: RoomChange[] = [];
  for (const [number, old] of oldByRoom) {
    const nu = newByRoom.get(number);
    if (old.typeOverridden) continue;
    if (old.cleaningType === CARRYOVER) continue; // F1: Rest vom Vortag bleibt stehen bzw. bekommt seine heutige Art — keine „entfällt“-Meldung
    const r = roomByNumber.get(number);
    if (!r) continue;
    if (!nu) typeChanges.push({ number, floor: r.floor, roomId: old.roomId, from: old.cleaningType, to: "—" });
    else if (nu.cleaningType !== old.cleaningType) typeChanges.push({ number, floor: r.floor, roomId: old.roomId, from: old.cleaningType, to: nu.cleaningType });
  }
  changedAssigned = typeChanges.filter((c) => !!roomByNumber.get(c.number)?.assignedToId).length;
  for (const [number, old] of oldByRoom) if (!newByRoom.has(number) && !old.typeOverridden && old.cleaningType !== CARRYOVER) await prisma.dayRoomPlan.delete({ where: { id: old.id } });
  const lcoAfter = (await getSettings()).lateCheckoutAfterMinutes; // Betrieb L2: Late Check-out aus dem Report
  // F11: von Hand gesetzte ETA/VIP nie still überschreiben — weicht Opera ab, bleibt der Handwert und das System fragt (manualValues.ts)
  const manual = await readManual(date);
  const asked: Parameters<typeof askArrivalConflicts>[1] = [];
  for (const r of derived.rooms) {
    const room = roomByNumber.get(r.room)!;
    const old = oldByRoom.get(r.room);
    // F3: Zimmerwechsel — Zeile des alten Zimmers (roomChangeTo) und Zeilen zu umgezogenen Aufenthalten nicht aus Opera überschreiben
    if (old?.roomChangeTo || (r.stay && movedKeys.has(`${r.room}|${r.stay}`)) || (r.arrivingStay && movedKeys.has(`${r.room}|${r.arrivingStay}`))) continue;
    const rec = reconcile(manual[room.id], { eta: r.eta, vip: r.vip });
    for (const f of rec.asked) {
      const c = manual[room.id].conflict![f]!;
      asked.push({ roomId: room.id, number: r.room, field: f, opera: c.opera, manual: c.manual });
    }
    const base = {
      laundryDue: r.laundryDue, nights: r.nights, vip: rec.value.vip, eta: rec.value.eta,
      stayId: r.stay ? stayIdByKey.get(`${r.room}|${r.stay}`) ?? null : null,
      arrivingStayId: r.arrivingStay ? stayIdByKey.get(`${r.room}|${r.arrivingStay}`) ?? null : null,
      ...mergedLateCheckout(old, lateCheckoutFrom(r.depTime, lcoAfter)),
    };
    if (old?.typeOverridden) await prisma.dayRoomPlan.update({ where: { id: old.id }, data: { ...base, derivedType: r.cleaningType } });
    else if (old) await prisma.dayRoomPlan.update({ where: { id: old.id }, data: { ...base, cleaningType: r.cleaningType } });
    else await prisma.dayRoomPlan.create({ data: { ...base, date, roomId: room.id, cleaningType: r.cleaningType } });
  }

  if (Object.keys(manual).length) await writeManual(date, manual);
  if (asked.length) await askArrivalConflicts(date, asked);

  // Forecast-Gegenprobe (nur Warnung)
  const fc = await prisma.forecastDay.findUnique({ where: { date } });
  issues.push(...compareWithForecast(derived.figures, fc ? { date, occupiedRooms: fc.occupiedRooms, arrivals: fc.arrivals, departures: fc.departures } : null));

  // ── Traces ───────────────────────────────────────────────────────────────
  const deptMap = await getTraceDeptMap();
  const candidates = [
    ...arrivals.flatMap((a) => a.traces.map((t) => ({ room: a.room, code: t.code, date: t.date, text: t.text, source: "ARRIVALS" }))),
    ...known(trc?.rows ?? []).map((t) => ({ room: t.room, code: t.code, date: t.date, text: t.text, source: "TRACES" })),
  ];
  const unknownCodes = new Set<string>();
  let newTraces = 0;
  const createdTraces: NewTrace[] = [];
  for (const c of candidates) {
    const dedupeKey = traceKey(c.room, c.code, c.date, c.text);
    const existing = (await prisma.trace.findUnique({ where: { dedupeKey } }))
      ?? (await prisma.trace.findUnique({ where: { dedupeKey: legacyTraceKey(c.room, c.code, c.date, c.text) } }));
    if (existing) { // erledigte bleiben erledigt; nach der Nachtlöschung kommt nur der Text zurück
      if (existing.text === "") await prisma.trace.update({ where: { id: existing.id }, data: { text: c.text } });
      continue;
    }
    const classified = classifyTraceText(c.text);
    const code = c.code.toUpperCase();
    if (!classified && !(code in deptMap)) unknownCodes.add(code);
    await prisma.trace.create({ data: {
      roomId: roomByNumber.get(c.room)!.id, code: c.code, date: c.date, text: c.text, source: c.source, dedupeKey,
      dept: classified ? "HOUSEMAN" : deptMap[code] ?? "HOUSEKEEPING",
    } });
    newTraces++;
    createdTraces.push({ number: c.room, floor: roomByNumber.get(c.room)!.floor, dept: classified ? "HOUSEMAN" : deptMap[code] ?? "HOUSEKEEPING" });
  }
  if (unknownCodes.size) issues.push(issue("WARNING", "UNKNOWN_TRACE_CODE",
    `Unbekannte Trace-Codes (${[...unknownCodes].sort().join(", ")}): Housekeeping vorbelegt. Zuordnung unter Einstellungen "traceDept.<CODE>" ergänzen. Bekannt: ${Object.keys(TRACE_DEPT_DEFAULTS).join(", ")}.`));

  // Bett-Traces → Hausmann-Aufgabe. Twin-Rückbau erst, wenn das Zimmer heute abreist.
  let roomTasks = 0;
  const departingToday = new Set(derived.rooms.filter((r) => r.cleaningType === "DEPARTURE" || r.cleaningType === "SAME_DAY_TURN").map((r) => r.room));
  const pending = await prisma.trace.findMany({ where: { status: "OPEN", roomTaskId: null, dept: "HOUSEMAN" }, include: { room: { select: { id: true, number: true } } } });
  for (const t of pending) {
    const task = classifyTraceText(t.text);
    if (!task) continue;
    if (task.type === "TWIN_REVERT" && !departingToday.has(t.room.number)) continue;
    const rt = await createRoomTask({ room: t.room, type: task.type, note: task.note ?? null, createdById: userId });
    await prisma.trace.update({ where: { id: t.id }, data: { roomTaskId: rt.id } });
    roomTasks++;
  }

  // Jede betroffene Person erfährt von Änderungen ihrer Liste (nicht beim allerersten Import des Tages)
  if (existingPlan.length > 0) await notifyListUpdate({ date, actorId: userId, changes: typeChanges, newTraces: createdTraces, source: "IMPORT" });
  await audit({ action: "DAY_PLAN_MERGED", userId, meta: { date, figures: derived.figures, newTraces, roomTasks, issues: issues.length, changedRooms, first: existingPlan.length === 0 } });
  return {
    date, figures: derived.figures, issues, changedRooms,
    counts: { stays: derived.stays.length, staysNeedingReview: missing.length, traces: newTraces, roomTasks, changedAssigned },
  };
}

/** Morgendlicher Zimmerstatus (siehe boardStatus.ts): alle sauber, nur nachweislich belegte/belegt gewesene schmutzig. */
async function initRoomStatus(date: string, plan: { roomId: string; cleaningType: string }[], inHouseRooms: Set<string>, userId: string) {
  const rooms = await prisma.room.findMany({ select: { id: true, number: true, status: true, statusSince: true } });
  const needs = new Set(plan.filter((p) => p.cleaningType === "DEPARTURE" || p.cleaningType === "SAME_DAY_TURN" || p.cleaningType === "STAYOVER").map((p) => p.roomId));
  // F1: Rest vom Vortag bleibt schmutzig, auch nach einem Nachimport (dann stammt `statusSince` schon von heute) — außer gereinigt (CLEAN)
  const statusOf = new Map(rooms.map((r) => [r.id, r.status]));
  for (const p of plan) if (p.cleaningType === CARRYOVER && statusOf.get(p.roomId) !== "CLEAN") needs.add(p.roomId);
  for (const r of rooms) if (inHouseRooms.has(r.number)) needs.add(r.id);
  // Anreise in ein (laut Board) sauberes Zimmer: vor der Anreise vom Supervisor prüfen und freigeben lassen
  const check = new Set(plan.filter((p) => p.cleaningType === "ARRIVAL" && !needs.has(p.roomId)).map((p) => p.roomId));
  const key = `boardInit:${date}`;
  const stored = await prisma.setting.findUnique({ where: { key } });
  const old: StatusMarker = stored ? JSON.parse(stored.value) : {};
  const { updates, marker, carryover, origins } = planBoardStatus({ rooms, needsCleaning: needs, needsCheck: check, marker: old, dayStart: berlinToUtc(date, "00:00") });
  const now = clockNow();
  for (const u of updates) {
    const room = await prisma.room.update({ where: { id: u.id }, data: { status: u.status, statusSince: now, blockReason: null, blockedSince: null, reworkNote: null } });
    marker[u.id] = [room.status, room.statusSince.toISOString(), ...origins[u.id]]; // F9 (A5): Ursprungsstand mitführen
    broadcast("room:update", { room });
  }
  const value = JSON.stringify(marker);
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  await prisma.setting.deleteMany({ where: { key: { startsWith: "boardInit:", not: key } } });
  if (updates.length) {
    const dirty = updates.filter((u) => u.status === "DIRTY").length;
    const toCheck = updates.filter((u) => u.status === "CLEAN").length;
    await audit({ action: "BOARD_STATUS_INIT", userId, meta: { date, dirty, toCheck, inspected: updates.length - dirty - toCheck } });
  }
  return recordCarryover(date, carryover, plan, rooms);
}

/**
 * F1: Rest vom Vortag sichtbar machen — eigener Tagesplan-Eintrag (Art CARRYOVER) für Zimmer ohne heutigen Eintrag, damit sie
 * in Zuteilungsvorschlag, Tageszahlen und Listen mitzählen. Einträge bleiben den ganzen Tag stehen (auch wenn das Zimmer gereinigt ist).
 * Der Duty Manager bekommt eine Warnung (nur Zimmernummern, keine Gastdaten; je Stand einmal). Liefert die Zimmernummern.
 */
async function recordCarryover(date: string, ids: string[], plan: { roomId: string }[], rooms: { id: string; number: string }[]): Promise<string[]> {
  const planned = new Set(plan.map((p) => p.roomId));
  for (const roomId of ids) {
    if (planned.has(roomId)) continue; // z. B. Anreise in ein gestern nicht gereinigtes Zimmer: behält seine Art
    await prisma.dayRoomPlan.upsert({ where: { date_roomId: { date, roomId } }, create: { date, roomId, cleaningType: CARRYOVER }, update: {} });
  }
  const all = await prisma.dayRoomPlan.findMany({ where: { date, cleaningType: CARRYOVER }, select: { roomId: true } });
  const numberOf = new Map(rooms.map((r) => [r.id, r.number]));
  // Nur Zimmer mit eigener Art „Rest vom Vortag“ — dieselbe Liste wie der Hinweis in /planung (house.ts)
  const numbers = all.map((p) => numberOf.get(p.roomId)).filter((n): n is string => !!n)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (numbers.length) {
    const dedupeKey = `CARRYOVER:${date}:${numbers.join(",")}`;
    if (!(await prisma.notification.findFirst({ where: { dedupeKey } }))) {
      const list = numbers.join(", ");
      const notification = await prisma.notification.create({ data: {
        type: "CARRYOVER", level: "warning", targetRole: "duty_manager",
        message: `${numbers.length} Zimmer seit gestern nicht gereinigt: ${list}`,
        ...keyed("notify.carryover", { count: numbers.length, rooms: list }), dedupeKey,
      } });
      broadcast("notification:new", { notification });
    }
  }
  return numbers;
}

/**
 * Tagesplan auf das Board übernehmen: setzt die Felder, die Planungshub,
 * Grundriss und Wäschelogik schon lesen (isCheckoutToday, occupancy, Arrival,
 * lastLinenChangeAt) und setzt den morgendlichen Zimmerstatus (alle sauber, nur nachweislich belegte schmutzig).
 * Zuteilungen bleiben unberührt; was heute schon bearbeitet wurde, behält seinen Status.
 */
export async function applyDayPlanToBoard(date: string, userId: string) {
  const plan = await prisma.dayRoomPlan.findMany({ where: { date }, include: { room: true } });
  if (!plan.length) throw new Error(`Für den ${date} gibt es keinen Tagesplan. Bitte zuerst berechnen.`);
  // Belegung der Zimmer ohne Reinigung heute: aus der In-House-Liste (Tagesbelegung) des Planungshubs — nie ein alter Board-Stand.
  const inhouse = await prisma.importBatch.findFirst({ where: { type: "INHOUSE", status: "APPLIED" }, orderBy: { appliedAt: "desc" }, include: { rows: true } });
  // Nur wirklich anwesende Gäste: RESV-Zeilen (Anreise heute, noch nicht da) machen ein Zimmer weder belegt noch schmutzig.
  const inHouseRooms = new Set((inhouse?.rows ?? []).filter((r) => (JSON.parse(r.payload) as InHouseRow).status !== "RESV")
    .map((r) => r.room).filter((n): n is string => !!n));
  const notes: string[] = [];
  if (!inhouse) notes.push("Keine In-House-Liste: Zimmer ohne Eintrag im Tagesplan gelten als frei.");
  else if (inhouse.rowCount > 0 && !inhouse.rows.length) notes.push("In-House-Liste nachts gelöscht: Zimmer ohne Eintrag im Tagesplan gelten als frei — bitte neu einlesen.");
  const planned = new Set(plan.map((p) => p.roomId));
  let changed = 0;

  for (const p of plan) {
    const checkout = p.cleaningType === "DEPARTURE" || p.cleaningType === "SAME_DAY_TURN";
    const arrivingStay = p.arrivingStayId ? await prisma.stay.findUnique({ where: { id: p.arrivingStayId } }) : null;
    const occupied = p.roomChangeTo ? false // F3: Gast ist per Zimmerwechsel ausgezogen
      : p.cleaningType === CARRYOVER ? inHouseRooms.has(p.room.number) // F1: Rest vom Vortag ist nur laut In-House belegt
      : p.cleaningType !== "ARRIVAL" || arrivingStay?.status === "IN_HOUSE";
    const data: { isCheckoutToday: boolean; occupancy: string } = { isCheckoutToday: checkout, occupancy: occupied ? "OCCUPIED" : "VACANT" };
    // Wäschewechsel-Datum wird nie aus der Anreise erfunden: Room.lastLinenChangeAt kommt nur aus einem erfassten Wechsel.
    if (p.room.isCheckoutToday !== data.isCheckoutToday || p.room.occupancy !== data.occupancy) {
      const room = await prisma.room.update({ where: { id: p.roomId }, data });
      broadcast("room:update", { room });
      changed++;
    }
  }
  // Alle anderen Zimmer: keine Abreise heute (sonst stünden sie in den Departures), belegt nur laut In-House-Liste.
  for (const r of await prisma.room.findMany({ where: { id: { notIn: [...planned] } } })) {
    const occupancy = inHouseRooms.has(r.number) ? "OCCUPIED" : "VACANT";
    if (!r.isCheckoutToday && r.occupancy === occupancy) continue;
    const room = await prisma.room.update({ where: { id: r.id }, data: { isCheckoutToday: false, occupancy } });
    broadcast("room:update", { room });
    changed++;
  }

  const carryover = await initRoomStatus(date, plan, inHouseRooms, userId);
  if (carryover.length) notes.push(`${carryover.length} Zimmer seit gestern nicht gereinigt: ${carryover.join(", ")}.`);

  // Erwartete Anreisen (Arrival) aus der Liste; manuell angelegte bleiben, frühere Import-Anreisen werden ersetzt.
  await prisma.arrival.deleteMany({ where: { source: "IMPORT", status: "EXPECTED" } });
  const manualArr = await readManual(date); // F11: Handwerte (ETA/VIP) gelten auch für die neu angelegte Anreise
  let arrivalsCreated = 0;
  for (const p of plan.filter((x) => x.arrivingStayId)) {
    const stay = await prisma.stay.findUnique({ where: { id: p.arrivingStayId! } });
    if (!stay || stay.status === "IN_HOUSE") continue; // schon eingecheckt (Frühanreise)
    await prisma.arrival.create({ data: {
      roomId: p.roomId, guestName: stay.guestName,
      eta: (() => { const m = manualArr[p.roomId]?.eta; const t = m !== undefined ? m : stay.arrivalTime; return t ? berlinToUtc(date, t) : null; })(),
      vip: manualArr[p.roomId]?.vip ?? stay.vip, status: "EXPECTED", source: "IMPORT", createdById: userId,
    } });
    arrivalsCreated++;
  }
  await audit({ action: "DAY_PLAN_APPLIED", userId, meta: { date, rooms: plan.length, changedRooms: changed, arrivalsCreated } });
  broadcast("arrival:update", {});
  return { rooms: plan.length, changedRooms: changed, arrivalsCreated, notes, carryover };
}

/** Reinigungsart eines Zimmers manuell ändern (Supervisor); der Listen-Wert bleibt in derivedType erhalten. */
export async function overrideCleaningType(date: string, roomNumber: string, cleaningType: DayCleaningType, userId: string) {
  const row = await prisma.dayRoomPlan.findFirst({ where: { date, room: { number: roomNumber } } });
  if (!row) throw new Error("Zimmer nicht im Tagesplan.");
  const derivedType = row.typeOverridden ? row.derivedType : row.cleaningType;
  const same = cleaningType === derivedType;
  const updated = await prisma.dayRoomPlan.update({ where: { id: row.id }, data: { cleaningType, typeOverridden: !same, derivedType: same ? null : derivedType } });
  await audit({ action: "CLEANING_TYPE_CHANGED", userId, roomId: row.roomId, meta: { date, from: row.cleaningType, to: cleaningType } });
  const room = await prisma.room.findUnique({ where: { id: row.roomId }, select: { number: true, floor: true } });
  if (room && row.cleaningType !== cleaningType) await notifyListUpdate({ date, actorId: userId, changes: [{ number: room.number, floor: room.floor, roomId: row.roomId, from: row.cleaningType, to: cleaningType }], newTraces: [], source: "MANUAL" });
  return updated;
}
