import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * F12 „DM-Lagebild“: Gastwunsch live beim DM, Gast-DND mit „gesetzt von“, Pause > 30 Min → Supervisor-Meldung (+15 → DM),
 * überfällige Anreise in „Braucht Aufmerksamkeit“. Wegwerf-DB (SQLite), erfundene Namen, Zeit immer explizit.
 */
const { dir, url } = vi.hoisted(() => {
  const fs = require("node:fs") as typeof import("node:fs");
  const os = require("node:os") as typeof import("node:os");
  const p = require("node:path") as typeof import("node:path");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "stayclean-f12-"));
  return { dir: d, url: `file:${p.join(d, "test.db")}` };
});
vi.mock("@/lib/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/realtime", async (orig) => ({ ...(await orig<typeof import("@/lib/realtime")>()), broadcast: vi.fn(), emitTo: vi.fn() }));

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { broadcast, planBroadcast } from "@/lib/realtime";
import { berlinToUtc } from "@/lib/dayplan/time";
import { getSettings } from "@/lib/settings";
import type { SettingsShape } from "@/lib/domain";
import { runGuestAction } from "@/lib/guestActions";
import { loadAttention } from "@/lib/dm/attentionData";
import { attentionItems, pauseStage } from "@/lib/dm/attention";
import { escalatePauses } from "@/lib/notify/opsAlerts";

const D = "2026-12-01"; // erfundener Betriebstag
const at = (hhmm: string) => berlinToUtc(D, hhmm);
const GUEST = "Gastmann"; // erfundener Nachname; darf in keiner Meldung stehen
const ids: Record<string, string> = {};
let s: SettingsShape;

const req = (body: unknown) => new NextRequest("http://x/api/guest", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const guestRoom = async (n: string) => prisma.room.findUniqueOrThrow({ where: { number: n } });
async function reset() {
  await prisma.notification.deleteMany();
  await prisma.arrival.deleteMany();
  await prisma.guestRequest.deleteMany();
  await prisma.workPause.deleteMany();
  await prisma.room.updateMany({ data: { status: "INSPECTED", blockReason: null } });
}

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --schema prisma/schema.prisma", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  const user = async (k: string, role: string, extra: Record<string, unknown> = {}) => {
    ids[k] = (await prisma.user.create({ data: { email: `${k}@x.test`, name: `${k} Test`, passwordHash: "x", role, ...extra } })).id;
  };
  await prisma.user.create({ data: { email: "guest-system@hotel.test", name: "Gast-System", passwordHash: "x", role: "guest" } });
  await user("hkA", "room_attendant"); await user("sup3", "supervisor", { assignedFloors: "3" }); await user("dm", "duty_manager"); await user("fo", "front_office");
  for (const n of ["301", "302", "303"]) ids[`r${n}`] = (await prisma.room.create({ data: { number: n, floor: 3, section: "3A", type: "STANDARD", status: "INSPECTED" } })).id;
  s = await getSettings();
}, 60_000);
afterAll(async () => {
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

describe("V3-A1-05 Gastwunsch live beim Duty Manager", () => {
  it("guestrequest:new geht an den DM-Raum, der Wunsch steht im Lagebild und unter „Braucht Aufmerksamkeit“", async () => {
    await reset();
    vi.mocked(broadcast).mockClear();
    const res = await runGuestAction("clean-request", await guestRoom("302"), req({ timing: "NOW" }));
    expect(res.status).toBe(201);
    const sent = vi.mocked(broadcast).mock.calls.find(([e]) => e === "guestrequest:new");
    expect(sent).toBeTruthy();
    expect(planBroadcast("guestrequest:new", sent![1]).flatMap((p) => p.rooms)).toContain("role:duty_manager");
    // Meldung (notification:new) erreicht den DM ebenfalls
    const note = vi.mocked(broadcast).mock.calls.find(([e]) => e === "notification:new");
    expect(planBroadcast("notification:new", note![1]).flatMap((p) => p.rooms)).toContain("role:duty_manager");

    const a = await loadAttention(at("10:05"));
    expect(a.guestRequests.map((g) => [g.number, g.kind, g.status])).toEqual([["302", "CLEAN_REQUEST", "RECEIVED"]]);
    expect(a.items.some((i) => i.kind === "GUEST_REQUEST" && i.roomNumber === "302")).toBe(true);
  });
});

describe("V3-A1-07 Gast-DND in der DND-Kachel mit „gesetzt von“", () => {
  it("Gast-DND = Quelle GUEST mit Beginn, Personal-DND = Name der Kraft", async () => {
    await reset();
    expect((await runGuestAction("dnd", await guestRoom("301"), req({ window: "TWO_HOURS" }))).status).toBe(201);

    await prisma.room.update({ where: { id: ids.r303 }, data: { status: "BLOCKED", blockReason: "DND", statusSince: at("09:00") } });
    await prisma.auditLog.create({ data: { action: "STATUS_CHANGE", userId: ids.hkA, roomId: ids.r303, fromStatus: "DIRTY", toStatus: "BLOCKED" } });

    const a = await loadAttention(at("10:00"));
    const g = a.dnd.find((d) => d.number === "301")!;
    expect(g.source).toBe("GUEST");
    expect(g.setBy).toBeNull(); // Anzeige „Gast“
    expect(g.since).toBeTruthy();
    const st = a.dnd.find((d) => d.number === "303")!;
    expect([st.source, st.setBy]).toEqual(["STAFF", "hkA Test"]);
  });
});

describe("V3-A1-08 Pause über Soll", () => {
  it("ab 30 Min Meldung an den Supervisor der Etage, ab 45 Min auch an den DM; nur einmal", async () => {
    await reset();
    expect(s.pauseTargetMinutes).toBe(30);
    await prisma.workPause.create({ data: { targetType: "ROOM", targetId: ids.r302, roomId: ids.r302, reason: "BREAK", pausedById: ids.hkA, pausedAt: at("12:04") } });

    expect(await escalatePauses(at("12:30"), s)).toEqual([]);
    await escalatePauses(at("12:35"), s);
    let notes = await prisma.notification.findMany({ where: { type: "PAUSE_OVERDUE" } });
    expect(notes.map((n) => [n.targetRole, n.targetUserId])).toEqual([["supervisor", ids.sup3]]);

    await escalatePauses(at("12:40"), s); // keine Doppelmeldung
    expect(await prisma.notification.count({ where: { type: "PAUSE_OVERDUE" } })).toBe(1);

    await escalatePauses(at("12:50"), s);
    notes = await prisma.notification.findMany({ where: { type: "PAUSE_OVERDUE" }, orderBy: { createdAt: "asc" } });
    expect(notes.map((n) => n.targetRole)).toEqual(["supervisor", "duty_manager"]);
    expect(notes[1].level).toBe("critical");

    const a = await loadAttention(at("12:50"));
    expect(a.pauses.map((p) => [p.name, p.since])).toEqual([["hkA Test", at("12:04").toISOString()]]);
    expect(a.items.find((i) => i.kind === "PAUSE_OVER")?.severity).toBe("critical");
  });
  it("Stufen", () => {
    expect([pauseStage(29, 30), pauseStage(30, 30), pauseStage(44, 30), pauseStage(45, 30)]).toEqual(["none", "supervisor", "supervisor", "dm"]);
  });
});

describe("Überfällige Anreise in „Braucht Aufmerksamkeit“", () => {
  it("Zimmer nicht freigegeben, ETA vorbei → kritisch ganz oben; freigegeben → verschwindet", async () => {
    await reset();
    await prisma.room.update({ where: { id: ids.r301 }, data: { status: "DIRTY" } });
    await prisma.arrival.create({ data: { roomId: ids.r301, guestName: GUEST, eta: at("14:00"), vip: true, createdById: ids.fo } });
    await prisma.guestRequest.create({ data: { roomId: ids.r302, kind: "CONTACT", createdAt: at("13:00") } });

    const a = await loadAttention(at("14:20"));
    expect(a.items[0]).toMatchObject({ kind: "ARRIVAL_OVERDUE", severity: "critical", roomNumber: "301", vars: { min: 20, vip: 1 } });
    // F12b (Simon 5): der Duty Manager sieht den Gastnamen (Kurzform) am Punkt — nie in `vars` (Meldungstexte/Logbuch)
    expect(a.items[0].guest).toBe(GUEST);
    expect(JSON.stringify(a.items.map((i) => i.vars))).not.toContain(GUEST);

    await prisma.room.update({ where: { id: ids.r301 }, data: { status: "INSPECTED" } });
    expect((await loadAttention(at("14:20"))).items.some((i) => i.kind === "ARRIVAL_OVERDUE")).toBe(false);
  });
  it("leer = keine Punkte („Alles im Plan“); Sortierung nach Dringlichkeit", () => {
    const base = { now: at("10:00"), etaWarningMinutes: 45, pauseTargetMinutes: 30, backlogThreshold: 5, arrivals: [], orphaned: [], guestRequests: [], pauses: [], releaseByFloor: new Map<number, number>(), floorsWithoutSupervisor: [], staffWithoutFloor: [], behindPlan: null };
    expect(attentionItems(base)).toEqual([]);
    const items = attentionItems({ ...base, floorsWithoutSupervisor: [5], staffWithoutFloor: [{ id: "u", name: "X", role: "HM" }], behindPlan: { at: at("09:00"), vars: { n: 4, need: 3, cap: 2 } },
      arrivals: [{ id: "a", roomId: "r", number: "401", floor: 4, eta: at("09:50"), vip: false, roomStatus: "DIRTY" }] });
    expect(items.map((i) => i.kind)).toEqual(["ARRIVAL_OVERDUE", "BEHIND_PLAN", "FLOOR_NO_SUP", "STAFF_NO_FLOOR"]);
  });
});
