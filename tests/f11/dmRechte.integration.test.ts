import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * F11 „DM-Rechte & Kleinfixes“ (Simulation v3, Tag 1): 403/200 je Rolle für jede erweiterte Stelle, ETA → Zimmerkarte,
 * Personal anfordern → DM-Meldung, DM nimmt eine Kraft ins Tagesteam, Etage 5 = 18 Zimmer. Wegwerf-DB, erfundene Namen.
 */
const { dir, url } = vi.hoisted(() => {
  const fs = require("node:fs") as typeof import("node:fs");
  const os = require("node:os") as typeof import("node:os");
  const p = require("node:path") as typeof import("node:path");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "stayclean-f11-"));
  return { dir: d, url: `file:${p.join(d, "test.db")}` };
});
vi.mock("@/lib/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
const getSessionMock = vi.fn();
vi.mock("@/lib/auth", () => ({ getSession: (...a: unknown[]) => getSessionMock(...a) }));
vi.mock("@/lib/realtime", () => ({ broadcast: vi.fn(), emitTo: vi.fn() }));

import { prisma } from "@/lib/db";
import type { Role } from "@/lib/domain";
import { berlinToday } from "@/lib/import/businessDay";
import { berlinToUtc } from "@/lib/dayplan/time";
import { loadRoomRows } from "@/lib/lists/dayRows";
import { hkPoolWhere } from "@/lib/planung/dayTeamPool";
import { getRoomDetail } from "@/lib/rooms/roomDetail";
import { HOTEL, roomNumbersForFloor } from "@/lib/floorplan/hotelDeRome";
import { ROOM_LIST } from "@/lib/rooms/roomList";
import { navFor } from "@/lib/nav";
import { PATCH as arrivalPatch } from "@/app/api/arrivals/[id]/route";
import { GET as teamGet, POST as teamPost } from "@/app/api/planung/team/today/route";
import { POST as notifyPost } from "@/app/api/notifications/route";
import { GET as conflictsGet, POST as conflictsPost } from "@/app/api/arrivals/conflicts/route";
import { readManual, reconcile, writeManual, askArrivalConflicts } from "@/lib/arrivals/manualValues";

const ids: Record<string, string> = {};
const GUEST = "Gastmann"; // erfundener Nachname; darf in keiner Meldung/keinem Logbuch stehen
let D: string;
const as = (key: string, role: Role) => { getSessionMock.mockReset(); getSessionMock.mockResolvedValue({ userId: ids[key], name: key, role }); };
const req = (method: string, body?: unknown) => new NextRequest("http://x", { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
const patchArrival = (body: unknown) => arrivalPatch(req("PATCH", body), { params: Promise.resolve({ id: ids.arr }) });

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --schema prisma/schema.prisma", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  D = berlinToday();
  const user = async (k: string, role: string, extra: Record<string, unknown> = {}) => {
    ids[k] = (await prisma.user.create({ data: { email: `${k}@x.test`, name: `${k} Test`, passwordHash: "x", role, ...extra } })).id;
  };
  await user("hk", "room_attendant"); await user("hkOff", "room_attendant", { hkActive: false, absentDate: D });
  await user("sup", "supervisor", { assignedFloors: "3" }); await user("dm", "duty_manager"); await user("fo", "front_office");
  ids.room = (await prisma.room.create({ data: { number: "301", floor: 3, section: "3A", type: "STANDARD", status: "DIRTY" } })).id;
  await prisma.dayRoomPlan.create({ data: { date: D, roomId: ids.room, cleaningType: "SAME_DAY_TURN", eta: "15:00" } });
  ids.arr = (await prisma.arrival.create({ data: { roomId: ids.room, guestName: GUEST, eta: berlinToUtc(D, "15:00"), createdById: ids.fo } })).id;
}, 60_000);
afterAll(async () => {
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

describe("V3-A1-04 DM bearbeitet Anreisen", () => {
  it("403/200 je Rolle: Housekeeper 403, Supervisor nur „Sofort“ (ETA 403), Front Office und DM 200", async () => {
    as("hk", "room_attendant"); expect((await patchArrival({ eta: berlinToUtc(D, "12:00").toISOString() })).status).toBe(403);
    as("sup", "supervisor"); expect((await patchArrival({ eta: berlinToUtc(D, "12:00").toISOString() })).status).toBe(403);
    as("fo", "front_office"); expect((await patchArrival({ vip: false })).status).toBe(200);
    as("dm", "duty_manager"); expect((await patchArrival({ vip: false })).status).toBe(200);
  });

  it("DM ändert die ETA → Tagesplan und Zimmerkarte zeigen sofort die neue Zeit (auch VIP)", async () => {
    as("dm", "duty_manager");
    const res = await patchArrival({ eta: berlinToUtc(D, "11:30").toISOString(), vip: true });
    expect(res.status).toBe(200);
    expect(await prisma.dayRoomPlan.findFirst({ where: { date: D, roomId: ids.room }, select: { eta: true, vip: true } })).toEqual({ eta: "11:30", vip: true });
    const [row] = await loadRoomRows(D, { roomIds: [ids.room] }, null);
    expect(row.eta).toBe("11:30");
    expect(row.vip).toBe(true);
    // Logbuch ohne Gastnamen
    for (const a of await prisma.auditLog.findMany()) expect(a.meta ?? "").not.toContain(GUEST);
  });

  it("Zimmerfenster: Anreise-Id + Bearbeiten nur für Front Office/DM", async () => {
    const dm = await getRoomDetail(ids.room, "duty_manager");
    expect(dm?.arrivalId).toBe(ids.arr);
    expect(dm?.canEditArrival).toBe(true);
    expect((await getRoomDetail(ids.room, "front_office"))?.canEditArrival).toBe(true);
    expect((await getRoomDetail(ids.room, "supervisor"))?.canEditArrival).toBe(false);
  });
});

describe("V3-A1-10 Personal anfordern und Kraft für heute hinzufügen", () => {
  it("POST /api/notifications ohne Text: Housekeeper/Front Office 403, Supervisor 201 → dringende Meldung an den DM mit Zahlen", async () => {
    await prisma.notification.deleteMany();
    as("hk", "room_attendant"); expect((await notifyPost(req("POST", {}))).status).toBe(403);
    as("fo", "front_office"); expect((await notifyPost(req("POST", {}))).status).toBe(403);
    as("sup", "supervisor");
    const res = await notifyPost(req("POST", {}));
    expect(res.status).toBe(201);
    const [n] = await prisma.notification.findMany({ where: { type: "STAFFING_REQUEST" } });
    expect(n).toMatchObject({ targetRole: "duty_manager", level: "warning", messageKey: "planning.staffingRequestMessage" });
    expect(JSON.parse(n.messageVars ?? "{}")).toHaveProperty("needed");
    expect(n.message).not.toContain(GUEST);
  });

  it("GET/POST /api/planung/team/today: Housekeeper/Front Office 403, Supervisor und DM 200", async () => {
    for (const [k, r] of [["hk", "room_attendant"], ["fo", "front_office"]] as const) {
      as(k, r);
      expect((await teamGet()).status).toBe(403);
      expect((await teamPost(req("POST", { hkId: ids.hk }))).status).toBe(403);
    }
    as("sup", "supervisor"); expect((await teamGet()).status).toBe(200);
    as("dm", "duty_manager"); expect((await teamGet()).status).toBe(200);
  });

  it("DM nimmt eine nicht aktive, heute abgemeldete Kraft ins Tagesteam → planbar und zuteilbar", async () => {
    expect((await prisma.user.findMany({ where: await hkPoolWhere(D), select: { id: true } })).map((u) => u.id)).not.toContain(ids.hkOff);
    as("dm", "duty_manager");
    const before = await (await teamGet()).json() as { candidates: { id: string; inactive: boolean; absent: boolean }[] };
    expect(before.candidates.find((c) => c.id === ids.hkOff)).toMatchObject({ inactive: true, absent: true });

    const res = await teamPost(req("POST", { hkId: ids.hkOff }));
    expect(res.status).toBe(200);
    expect((await prisma.user.findMany({ where: await hkPoolWhere(D), select: { id: true } })).map((u) => u.id)).toContain(ids.hkOff);
    expect((await prisma.user.findUnique({ where: { id: ids.hkOff } }))?.absentDate).toBeNull();
    expect((await getRoomDetail(ids.room, "duty_manager"))?.attendants.map((a) => a.id)).toContain(ids.hkOff);
    const after = await (await teamGet()).json() as { people: { id: string; role: string }[] };
    expect(after.people.find((p) => p.id === ids.hkOff)?.role).toBe("HK");
    expect((await prisma.user.findUnique({ where: { id: ids.hkOff } }))?.hkActive).toBe(false); // Stammdaten unverändert
  });

  it("Unbekannte Person → 404 HK_NOT_FOUND, falsche Angaben → 400", async () => {
    as("dm", "duty_manager");
    const r = await teamPost(req("POST", { hkId: ids.sup }));
    expect(r.status).toBe(404);
    expect((await r.json()).code).toBe("HK_NOT_FOUND");
    expect((await teamPost(req("POST", { foo: 1 }))).status).toBe(400);
  });
});

describe("V3-A1-12/15", () => {
  it("DM-Menü hat Anreisen; „Übersicht“ (/supervisor) entfällt seit F12b — Kennzahlen stehen auf „Haus“", () => {
    const hrefs = navFor("duty_manager").map((e) => e.href);
    expect(hrefs).not.toContain("/supervisor");
    expect(hrefs).toContain("/front-office");
  });
  it("Etage 5 = 18 Zimmer wie die offizielle Zimmerliste", () => {
    expect(roomNumbersForFloor(5)).toHaveLength(18);
  });
  it("Grundriss = offizielle Zimmerliste der Chefin, jede Etage genau (32/36/33/26/18 = 145)", () => {
    for (const f of [1, 2, 3, 4, 5]) {
      expect([...roomNumbersForFloor(f)].sort()).toEqual(ROOM_LIST.filter((r) => r.floor === f).map((r) => r.number).sort());
    }
    expect([1, 2, 3, 4, 5].map((f) => roomNumbersForFloor(f).length)).toEqual([32, 36, 33, 26, 18]);
    expect(HOTEL.totalRooms).toBe(145);
  });
});

describe("Simon 30.11.: Opera-Nachimport ≠ Handwert → System fragt, welcher Wert gilt", () => {
  it("reine Regel: gleicher Wert erledigt den Handwert, anderer Wert fragt (Handwert bleibt bis zur Entscheidung)", () => {
    const same = { eta: "11:30" };
    expect(reconcile(same, { eta: "11:30", vip: false })).toEqual({ value: { eta: "11:30", vip: false }, asked: [] });
    expect(same.eta).toBeUndefined();
    const diff: Parameters<typeof reconcile>[0] = { eta: "11:30" };
    expect(reconcile(diff, { eta: "16:00", vip: false })).toEqual({ value: { eta: "11:30", vip: false }, asked: ["eta"] });
    expect(diff!.conflict?.eta).toEqual({ opera: "16:00", manual: "11:30" });
    // gleicher Opera-Wert noch einmal → keine zweite Meldung; „Handwert behalten“ gegen diesen Wert → keine Frage mehr
    expect(reconcile(diff, { eta: "16:00", vip: false }).asked).toEqual([]);
    const kept = { eta: "11:30", kept: { eta: "16:00" } };
    expect(reconcile(kept, { eta: "16:00", vip: false })).toEqual({ value: { eta: "11:30", vip: false }, asked: [] });
    expect(reconcile(kept, { eta: "17:00", vip: false }).asked).toEqual(["eta"]); // neuer Opera-Wert → wieder fragen
  });

  it("Handwert aus PATCH wird gemerkt; Nachimport mit anderer ETA → Frage + dringende Meldung an Front Office und DM ohne Gastnamen", async () => {
    as("fo", "front_office");
    expect((await patchArrival({ eta: berlinToUtc(D, "10:15").toISOString() })).status).toBe(200);
    const map = await readManual(D);
    expect(map[ids.room].eta).toBe("10:15");
    const rec = reconcile(map[ids.room], { eta: "16:00", vip: true });
    expect(rec).toEqual({ value: { eta: "10:15", vip: true }, asked: ["eta"] });
    await writeManual(D, map);
    await askArrivalConflicts(D, [{ roomId: ids.room, number: "301", field: "eta", opera: "16:00", manual: "10:15" }]);
    const ns = await prisma.notification.findMany({ where: { type: "ARRIVAL_VALUE_CONFLICT" } });
    expect(ns.map((n) => n.targetRole).sort()).toEqual(["duty_manager", "front_office"]);
    for (const n of ns) { expect(n.level).toBe("warning"); expect(n.messageKey).toBe("notify.arrivalValueQuestion"); expect(n.message).not.toContain(GUEST); }
  });

  it("GET/POST /api/arrivals/conflicts: Housekeeper/Supervisor 403, Front Office und DM 200", async () => {
    for (const [k, r] of [["hk", "room_attendant"], ["sup", "supervisor"]] as const) {
      as(k, r);
      expect((await conflictsGet()).status).toBe(403);
      expect((await conflictsPost(req("POST", { roomId: ids.room, field: "eta", choice: "opera" }))).status).toBe(403);
    }
    as("fo", "front_office");
    const list = await (await conflictsGet()).json() as { conflicts: unknown[] };
    expect(list.conflicts).toEqual([{ roomId: ids.room, number: "301", field: "eta", opera: "16:00", manual: "10:15" }]);
    as("dm", "duty_manager"); expect((await conflictsGet()).status).toBe(200);
    expect((await conflictsPost(req("POST", { foo: 1 }))).status).toBe(400);
  });

  it("„Handwert behalten“ → Frage weg, Wert bleibt; „Opera übernehmen“ → Tagesplan + Anreise mit Opera-Wert; Logbuch ohne Gastnamen", async () => {
    as("dm", "duty_manager");
    expect((await conflictsPost(req("POST", { roomId: ids.room, field: "eta", choice: "manual" }))).status).toBe(200);
    expect((await prisma.dayRoomPlan.findFirst({ where: { date: D, roomId: ids.room } }))?.eta).toBe("10:15");
    const again = await conflictsPost(req("POST", { roomId: ids.room, field: "eta", choice: "manual" }));
    expect(again.status).toBe(409);
    expect((await again.json()).code).toBe("NO_CONFLICT");
    const map = await readManual(D);
    expect(reconcile(map[ids.room], { eta: "16:00", vip: true }).asked).toEqual([]); // gleicher Opera-Wert fragt nicht nochmal

    // neuer Opera-Wert → neue Frage → Opera übernehmen
    const m2 = await readManual(D);
    reconcile(m2[ids.room], { eta: "17:45", vip: true });
    await writeManual(D, m2);
    as("fo", "front_office");
    expect((await conflictsPost(req("POST", { roomId: ids.room, field: "eta", choice: "opera" }))).status).toBe(200);
    expect((await prisma.dayRoomPlan.findFirst({ where: { date: D, roomId: ids.room } }))?.eta).toBe("17:45");
    expect((await prisma.arrival.findUnique({ where: { id: ids.arr } }))?.eta?.toISOString()).toBe(berlinToUtc(D, "17:45").toISOString());
    expect((await readManual(D))[ids.room]).toBeUndefined(); // Handwert erledigt
    const logs = await prisma.auditLog.findMany({ where: { action: "ARRIVAL_CONFLICT_RESOLVED" } });
    expect(logs).toHaveLength(2);
    for (const a of logs) expect(a.meta ?? "").not.toContain(GUEST);
  });
});
