import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Durchlauf gegen eine echte (Wegwerf-)SQLite-DB: Beispiel-PDFs → Import → Zusammenführung → Board.
 * Prüft Idempotenz, Zuteilungen bleiben fest, Hinweise bei Nachimport, Datenschutz-Whitelist.
 */
const { dir, url } = vi.hoisted(() => {
  const fs = require("node:fs") as typeof import("node:fs");
  const os = require("node:os") as typeof import("node:os");
  const p = require("node:path") as typeof import("node:path");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "stayclean-dayplan-"));
  return { dir: d, url: `file:${p.join(d, "test.db")}` };
});

vi.mock("@/lib/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});

import { prisma } from "@/lib/db";
import { applyDayPlanToBoard, mergeDay, overrideCleaningType } from "@/lib/dayplan/merge";
import * as build from "@/lib/import/sample/build";
import { todayScenario, TEST_CARD } from "@/lib/import/sample/scenario";
import { loadList, parseList } from "@/lib/import/readFile";
import { applyBatch, sha256, storeBatch } from "@/lib/import/store";
import { getHousemanList, setHousemanTraceStatus } from "@/lib/lists/housemanList";

// Die App arbeitet nur mit dem Betriebstag (Planungshub, src/lib/dayplan/hubDay.ts): Uhr auf den Testtag stellen.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-10-06T10:00:00Z"));

const TODAY = "2026-10-06";
const ROOMS = Array.from({ length: 20 }, (_, i) => String(101 + i));
const sc = todayScenario(TODAY, ROOMS, 145);
let userId = "";

async function importAll(opts: { skip?: string[] } = {}) {
  const files: [string, Uint8Array, Parameters<typeof parseList>[0]][] = [
    ["res_detail.pdf", await build.buildArrivalsPdf(sc), "ARRIVALS"],
    ["departure_all.pdf", await build.buildDeparturesPdf(sc), "DEPARTURES"],
    ["history_forecast.pdf", await build.buildForecastPdf(sc), "FORECAST"],
    ["traces_all.pdf", await build.buildTracesPdf(sc), "TRACES"],
  ];
  const known = new Set((await prisma.room.findMany()).map((r) => r.number));
  for (const [name, bytes, type] of files) {
    if (opts.skip?.includes(type)) continue;
    const result = parseList(type, await loadList(name, bytes), { today: TODAY });
    const { batch, critical } = await storeBatch({ result, uploadedById: userId, fileHash: sha256(bytes), knownRooms: known });
    expect(critical, `${type} kritisch`).toBe(false);
    await applyBatch(batch.id, userId);
  }
}

beforeAll(() => {
  execSync("npx prisma db push --skip-generate --schema prisma/schema.prisma", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
}, 90_000);
afterAll(async () => { await prisma.$disconnect(); rmSync(dir, { recursive: true, force: true }); });

describe("Tagesplan aus Import (Wegwerf-DB)", () => {
  it("bereitet Nutzer und Zimmer vor", async () => {
    userId = (await prisma.user.create({ data: { email: "sup@test", name: "Sup", passwordHash: "x", role: "supervisor" } })).id;
    for (const n of ROOMS) await prisma.room.create({ data: { number: n, floor: 1, section: "1A", type: "STANDARD" } });
    await prisma.room.create({ data: { number: "130", floor: 1, section: "1A", type: "STANDARD", occupancy: "OCCUPIED", isCheckoutToday: true } });
    await importAll();
  }, 60_000);

  it("leitet Arten, Zahlen und Aufenthalte ab", async () => {
    const r = await mergeDay(TODAY, userId);
    expect(r.figures).toEqual({ departures: 5, arrivals: 10, stayovers: 6, eveningOccupancy: 16, cleaningCount: 11 });
    expect(r.counts.stays).toBe(21);
    const plan = await prisma.dayRoomPlan.findMany({ where: { date: TODAY } });
    const by = (t: string) => plan.filter((p) => p.cleaningType === t).length;
    expect([by("DEPARTURE"), by("SAME_DAY_TURN"), by("STAYOVER"), by("ARRIVAL")]).toEqual([4, 1, 6, 9]);
    expect(await prisma.stay.count({ where: { source: "IMPORT", status: "IN_HOUSE" } })).toBe(14); // Abreisen + Bleiber + Frühanreisen
    // Forecast-Gegenprobe und Pflege der Traces
    expect(r.issues.map((i) => i.code)).toContain("FORECAST_MISMATCH"); // Beispiel-Forecast passt absichtlich nicht zum Haus mit 20 Zimmern
    expect(await prisma.trace.count()).toBeGreaterThanOrEqual(5);
  });

  it("Twin/Zusatzbett → Hausmann-Aufgaben; Rückbau nur weil das Zimmer heute abreist; keine Dubletten", async () => {
    const tasks = await prisma.roomTask.findMany({ include: { room: true } });
    expect(tasks.map((t) => `${t.room.number}:${t.type}`).sort()).toEqual(["102:TWIN_REVERT", "106:TWIN_SETUP", "116:SONSTIGES", "118:SONSTIGES"]);
  });

  it("Stay: Schlüssel Zimmer + Anreise, Token vorhanden, Name nur Anrede + Nachname", async () => {
    const stays = await prisma.stay.findMany({ include: { room: true } });
    expect(new Set(stays.map((s) => `${s.room.number}|${s.checkIn.toISOString().slice(0, 10)}`)).size).toBe(stays.length);
    expect(stays.every((s) => s.stayToken.length >= 20 && !s.guestName.includes(","))).toBe(true);
  });

  it("zweiter Lauf ändert nichts (idempotent)", async () => {
    const before = [await prisma.stay.count(), await prisma.trace.count(), await prisma.roomTask.count(), await prisma.dayRoomPlan.count()];
    const again = await mergeDay(TODAY, userId);
    expect(again.changedRooms).toEqual([]); // nichts geändert → keine Hervorhebung im Haus
    expect([await prisma.stay.count(), await prisma.trace.count(), await prisma.roomTask.count(), await prisma.dayRoomPlan.count()]).toEqual(before);
  });

  it("Board: setzt Abreise/Belegung/Anreisen/Wäsche-Zähler; Zimmer ohne Eintrag werden bei vollständigem Zeitraum geleert", async () => {
    const r = await applyDayPlanToBoard(TODAY, userId);
    expect(r.arrivalsCreated).toBe(7); // nur noch nicht eingecheckte Anreisen
    const rooms = Object.fromEntries((await prisma.room.findMany()).map((x) => [x.number, x]));
    expect(rooms["101"]).toMatchObject({ isCheckoutToday: true, occupancy: "OCCUPIED" });
    expect(rooms["130"]).toMatchObject({ isCheckoutToday: false, occupancy: "VACANT" });
    expect(rooms["106"].lastLinenChangeAt).toBeNull(); // Wechseldatum wird nie aus der Anreise erfunden (nur erfasste Wechsel)
    expect(await prisma.arrival.count({ where: { source: "IMPORT", status: "EXPECTED" } })).toBe(7);
    await applyDayPlanToBoard(TODAY, userId);
    expect(await prisma.arrival.count({ where: { source: "IMPORT", status: "EXPECTED" } })).toBe(7); // ersetzt statt verdoppelt
  });

  it("F11 (Simon 30.11.): Handwert-ETA ≠ Opera beim Nachimport → Handwert bleibt, System fragt (Meldung FO + DM); gleicher Wert erledigt ihn", async () => {
    const { recordManual, readManual } = await import("@/lib/arrivals/manualValues");
    const p = await prisma.dayRoomPlan.findFirstOrThrow({ where: { date: TODAY, eta: { not: null } }, include: { room: true } });
    const opera = p.eta!;
    const manual = opera === "09:05" ? "09:10" : "09:05";
    await recordManual(TODAY, p.roomId, { eta: manual });
    await mergeDay(TODAY, userId);
    expect((await prisma.dayRoomPlan.findFirstOrThrow({ where: { date: TODAY, roomId: p.roomId } })).eta).toBe(manual); // nie still überschrieben
    expect((await readManual(TODAY))[p.roomId].conflict?.eta).toEqual({ opera, manual });
    const ns = await prisma.notification.findMany({ where: { type: "ARRIVAL_VALUE_CONFLICT", roomId: p.roomId } });
    expect(ns.map((n) => n.targetRole).sort()).toEqual(["duty_manager", "front_office"]);
    await mergeDay(TODAY, userId); // gleicher Nachimport → keine zweite Meldung
    expect(await prisma.notification.count({ where: { type: "ARRIVAL_VALUE_CONFLICT", roomId: p.roomId } })).toBe(2);
    const arr = await prisma.arrival.findFirst({ where: { roomId: p.roomId, source: "IMPORT", status: "EXPECTED" } });
    if (arr) { // erwartete Anreise trägt ebenfalls den Handwert
      await applyDayPlanToBoard(TODAY, userId);
      const { berlinHHMM } = await import("@/lib/dayplan/time");
      expect(berlinHHMM((await prisma.arrival.findFirstOrThrow({ where: { roomId: p.roomId, source: "IMPORT", status: "EXPECTED" } })).eta!)).toBe(manual);
    }
    // Opera zieht nach (Handwert = Opera) → Handwert und Frage erledigt
    await recordManual(TODAY, p.roomId, { eta: opera });
    await mergeDay(TODAY, userId);
    expect((await readManual(TODAY))[p.roomId]).toBeUndefined();
    expect((await prisma.dayRoomPlan.findFirstOrThrow({ where: { date: TODAY, roomId: p.roomId } })).eta).toBe(opera);
  });

  it("F1 (K1): gestern DIRTY, heute nicht im Plan → bleibt schmutzig, „Rest vom Vortag“, zählt mit, DM-Hinweis einmal", async () => {
    const yesterday = new Date("2026-10-05T16:00:00Z");
    const mk = (number: string, status: string) => prisma.room.create({ data: { number, floor: 1, section: "1A", type: "STANDARD", status, statusSince: yesterday } });
    await mk("131", "DIRTY"); await mk("132", "IN_PROGRESS"); await mk("133", "CLEAN"); await mk("134", "INSPECTED"); await mk("135", "OUT_OF_ORDER");
    const r = await applyDayPlanToBoard(TODAY, userId);
    const st = Object.fromEntries((await prisma.room.findMany({ where: { number: { in: ["131", "132", "133", "134", "135"] } } })).map((x) => [x.number, x.status]));
    expect(st).toEqual({ "131": "DIRTY", "132": "DIRTY", "133": "CLEAN", "134": "INSPECTED", "135": "OUT_OF_ORDER" });
    expect(r.carryover).toEqual(["131", "132", "133"]);
    expect(r.notes.join(" ")).toContain("3 Zimmer seit gestern nicht gereinigt: 131, 132, 133");
    const plan = await prisma.dayRoomPlan.findMany({ where: { date: TODAY, cleaningType: "CARRYOVER" }, include: { room: true } });
    expect(plan.map((p) => p.room.number).sort()).toEqual(["131", "132", "133"]);
    // Tageszahlen: 131 und 132 sind zu reinigen, 133 (gereinigt, ungeprüft) nicht
    const { getDayNumbers } = await import("@/lib/dayplan/dayNumbersData");
    const { numbers } = await getDayNumbers(TODAY);
    expect(numbers.byKind.CARRYOVER).toBe(2);
    // Duty Manager: eine Warnung; zweiter Lauf und Nachimport legen keine zweite an und löschen den Rest vom Vortag nicht
    await applyDayPlanToBoard(TODAY, userId);
    await mergeDay(TODAY, userId);
    expect(await prisma.notification.count({ where: { type: "CARRYOVER", targetRole: "duty_manager", level: "warning" } })).toBe(1);
    expect(await prisma.dayRoomPlan.count({ where: { date: TODAY, cleaningType: "CARRYOVER" } })).toBe(3);
    expect(await prisma.notification.count({ where: { type: "LIST_UPDATED" } })).toBe(0); // keine „entfällt“-Meldung
    // Nachimport: 132 wurde morgens von IN_PROGRESS auf DIRTY gesetzt (statusSince = heute) — bleibt trotzdem schmutzig
    await applyDayPlanToBoard(TODAY, userId);
    const after = Object.fromEntries((await prisma.room.findMany({ where: { number: { in: ["131", "132", "133"] } } })).map((x) => [x.number, x.status]));
    expect(after).toEqual({ "131": "DIRTY", "132": "DIRTY", "133": "CLEAN" });
    // Heute gereinigt: bleibt im Plan, Morgenstatus fasst es nicht mehr an
    await prisma.room.update({ where: { number: "131" }, data: { status: "CLEAN", statusSince: new Date() } });
    await applyDayPlanToBoard(TODAY, userId);
    expect((await prisma.room.findUniqueOrThrow({ where: { number: "131" } })).status).toBe("CLEAN");
  });

  it("F1 (K3): heute zugeteiltes Zimmer ohne Tagesplan-Eintrag zählt als zu reinigen, Credits nach Zimmertyp", async () => {
    const att = await prisma.user.create({ data: { email: "k3@test", name: "K3", passwordHash: "x", role: "room_attendant" } });
    await prisma.room.create({ data: { number: "136", floor: 1, section: "1A", type: "STANDARD", status: "DIRTY", assignedToId: att.id, assignedOn: TODAY } });
    const { getDayNumbers } = await import("@/lib/dayplan/dayNumbersData");
    const { numbers } = await getDayNumbers(TODAY);
    expect(numbers.byKind.EXTRA).toBe(1);
    const { loadRoomRows } = await import("@/lib/lists/dayRows");
    const [row] = await loadRoomRows(TODAY, { assignedToId: att.id }, null);
    expect(row).toMatchObject({ number: "136", kind: "EXTRA" });
    expect(row.credits).toBeGreaterThan(0);
    await prisma.room.update({ where: { number: "136" }, data: { assignedToId: null, assignedOn: null } });
  });

  it("Nachimport: Zuteilung bleibt fest, Zimmer bekommt Hinweis; fehlender Aufenthalt wird markiert, nicht gelöscht", async () => {
    const attendant = await prisma.user.create({ data: { email: "att@test", name: "Att", passwordHash: "x", role: "room_attendant" } });
    // Heutige Zuteilung (assignedOn = heute, wie jeder Zuteilungsweg sie setzt) — nur sie bekommt die Nachimport-Meldung.
    await prisma.room.update({ where: { number: "101" }, data: { assignedToId: attendant.id, assignedOn: TODAY } });
    // Abreise von Zimmer 101 fällt aus der Liste: Nachimport mit geändertem Stand
    const batch = await prisma.importBatch.findFirstOrThrow({ where: { type: "DEPARTURES", status: "APPLIED" }, include: { rows: true } });
    await prisma.importRow.deleteMany({ where: { batchId: batch.id, room: "101" } });
    const stays = await prisma.stay.count();
    const r = await mergeDay(TODAY, userId);
    expect((await prisma.room.findUniqueOrThrow({ where: { number: "101" } })).assignedToId).toBe(attendant.id);
    expect(r.counts.changedAssigned).toBe(1);
    // Jede betroffene Person bekommt genau eine Meldung zu ihrer Liste (Zimmermädchen mit dem Zimmer, Duty Manager nicht vorhanden → keine)
    const mine = await prisma.notification.findMany({ where: { type: "LIST_UPDATED", targetUserId: attendant.id } });
    expect(mine).toHaveLength(1);
    expect(mine[0].message).toMatch(/^Nachimport: Deine Liste hat sich geändert — Zimmer 101: .* → entfällt\.$/);
    expect(await prisma.notification.count({ where: { type: "DAY_PLAN_CHANGED" } })).toBe(0); // keine rollenweiten Sammelmeldungen mehr
    expect(r.issues.map((i) => i.code)).toContain("STAY_MISSING");
    expect(await prisma.stay.count()).toBe(stays); // nichts gelöscht
    expect(await prisma.stay.count({ where: { needsReview: true } })).toBe(1);
  });

  it("Reinigungsart ändern: protokolliert, bleibt beim erneuten Lauf bestehen", async () => {
    await overrideCleaningType(TODAY, "105", "DEPARTURE", userId);
    await mergeDay(TODAY, userId);
    const row = await prisma.dayRoomPlan.findFirstOrThrow({ where: { date: TODAY, room: { number: "105" } } });
    expect(row).toMatchObject({ cleaningType: "DEPARTURE", typeOverridden: true, derivedType: "SAME_DAY_TURN" });
    expect(await prisma.auditLog.count({ where: { action: "CLEANING_TYPE_CHANGED" } })).toBe(1);
  });

  it("Datenschutz: keine Karten-, Preis-, Saldo- oder Conf-Nr. in Stay/Trace/Plan/Arrival/Log", async () => {
    const dump = JSON.stringify([
      await prisma.stay.findMany(), await prisma.trace.findMany(), await prisma.dayRoomPlan.findMany(),
      await prisma.arrival.findMany(), await prisma.auditLog.findMany(), await prisma.importRow.findMany(), await prisma.importIssue.findMany(),
    ]);
    for (const s of [TEST_CARD, "299.00", "598.00", "RACK", "Banquet", "1920"]) expect(dump, s).not.toContain(s);
  });
});

describe("Hausmann-Liste aus dem Import", () => {
  it("zeigt die Hausmann-Traces des Tages mit Etage, Gast nur als Kurzname", async () => {
    const list = await getHousemanList();
    expect(list.date).toBe(TODAY);
    expect(list.items.length).toBeGreaterThanOrEqual(4);
    expect(list.items.every((i) => i.status === "OPEN")).toBe(true);
    expect(list.items.some((i) => /twin|zusatz|extra/i.test(i.text))).toBe(true);
    // Gast: nie ein Vorname — im Beispiel nur erfundene Nachnamen mit Anrede
    for (const i of list.items) if (i.guest) expect(i.guest.split(" ").length).toBeLessThanOrEqual(3);
    expect((await getHousemanList(1)).items.length).toBe(list.items.length); // alle Beispielzimmer stehen auf Etage 1
    expect((await getHousemanList(2)).items).toHaveLength(0);
  });

  it("Abhaken speichert Zeitstempel, zieht die Aufgabe mit — und bleibt nach einem Nachimport erledigt", async () => {
    const before = await getHousemanList();
    const target = before.items.find((i) => i.roomTaskId)!;
    const res = await setHousemanTraceStatus(target.id, "DONE", { userId, role: "supervisor" });
    expect(res?.changed).toBe(true);
    const trace = await prisma.trace.findUniqueOrThrow({ where: { id: target.id } });
    expect(trace.status).toBe("DONE");
    expect(trace.doneAt).toBeInstanceOf(Date);
    expect((await prisma.roomTask.findUniqueOrThrow({ where: { id: target.roomTaskId! } })).status).toBe("DONE");

    const tasks = await prisma.roomTask.count();
    await importAll(); // Nachimport derselben Listen
    await mergeDay(TODAY, userId);
    expect((await prisma.trace.findUniqueOrThrow({ where: { id: target.id } })).status).toBe("DONE");
    expect(await prisma.roomTask.count()).toBe(tasks); // keine Dubletten
    const after = await getHousemanList();
    expect(after.items.find((i) => i.id === target.id)?.status).toBe("DONE");
    expect(after.items.at(-1)?.status).toBe("DONE"); // Erledigte stehen unten
  }, 60_000);

  it("Wieder öffnen setzt Zeitstempel zurück; Traces anderer Abteilungen lassen sich hier nicht abhaken", async () => {
    const done = (await getHousemanList()).items.find((i) => i.status === "DONE")!;
    await setHousemanTraceStatus(done.id, "OPEN", { userId, role: "supervisor" });
    expect((await prisma.trace.findUniqueOrThrow({ where: { id: done.id } })).doneAt).toBeNull();
    const other = await prisma.trace.findFirst({ where: { dept: { not: "HOUSEMAN" } } });
    if (other) expect(await setHousemanTraceStatus(other.id, "DONE", { userId, role: "supervisor" })).toBeNull();
  });
});

describe("F3: Nachimport nach einem Zimmerwechsel", () => {
  it("Opera führt den Gast noch im alten Zimmer: kein zweiter Aufenthalt, alter Gastbildschirm bleibt neutral, Zeilen bleiben", async () => {
    const { changeRoom } = await import("@/lib/rooms/roomChange");
    const { roomStayState } = await import("@/lib/guestStay");
    const plan = await prisma.dayRoomPlan.findMany({ where: { date: TODAY, cleaningType: "STAYOVER" }, include: { room: true } });
    let fromRoom: { id: string; number: string } | null = null, stayId = "";
    for (const p of plan) {
      const st = await roomStayState(p.roomId);
      if (st.kind === "active") { fromRoom = p.room; stayId = st.stay.id; break; }
    }
    expect(fromRoom).not.toBeNull();
    const target = await prisma.room.create({ data: { number: "140", floor: 1, section: "1A", type: "STANDARD", status: "INSPECTED", occupancy: "VACANT" } });
    const r = await changeRoom({ userId, name: "Sup", role: "supervisor" } as never, fromRoom!.id, target.id, "Lärm");
    expect(r.ok).toBe(true);
    const staysBefore = await prisma.stay.count();
    await mergeDay(TODAY, userId); // Opera-Listen unverändert: Gast steht dort noch im alten Zimmer
    expect(await prisma.stay.count()).toBe(staysBefore);
    expect((await prisma.stay.findUniqueOrThrow({ where: { id: stayId } })).roomId).toBe(target.id);
    expect((await roomStayState(fromRoom!.id)).kind).toBe("none");
    expect((await prisma.stay.findUniqueOrThrow({ where: { id: stayId } })).needsReview).toBe(false);
    expect(await prisma.dayRoomPlan.findUniqueOrThrow({ where: { date_roomId: { date: TODAY, roomId: fromRoom!.id } } })).toMatchObject({ cleaningType: "DEPARTURE", roomChangeTo: "140", stayId: null });
    await applyDayPlanToBoard(TODAY, userId);
    expect((await prisma.room.findUniqueOrThrow({ where: { id: fromRoom!.id } })).occupancy).toBe("VACANT");
  });
});
