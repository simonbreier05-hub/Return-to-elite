import { execSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * F10-Nachprüfung: PATCH „heute bis“ (Rechte, Betriebstag), Team-Schritt rechnet mit dem Schichtende, Ticker
 * (`runEscalations`) samt Etage ohne Supervisor, „Verwaist“ im Zimmerfenster/Glas-Liste. Wegwerf-DB, erfundene Namen.
 */
const { dir } = vi.hoisted(() => {
  const fs = require("node:fs") as typeof import("node:fs");
  const os = require("node:os") as typeof import("node:os");
  const p = require("node:path") as typeof import("node:path");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "stayclean-f10r-"));
  process.env.DATABASE_URL = `file:${p.join(d, "test.db")}`;
  return { dir: d };
});
const getSessionMock = vi.fn();
vi.mock("@/lib/auth", () => ({ getSession: (...a: unknown[]) => getSessionMock(...a) }));
vi.mock("@/lib/realtime", () => ({ broadcast: vi.fn(), emitTo: vi.fn() }));

import { prisma } from "@/lib/db";
import { berlinToUtc } from "@/lib/dayplan/time";
import { berlinToday } from "@/lib/import/businessDay";
import type { Role } from "@/lib/domain";
import { PATCH as hkPatch } from "@/app/api/housekeepers/[id]/route";
import { getTeamState } from "@/lib/planung/teamData";
import { runEscalations } from "@/lib/escalations";

const ids: Record<string, string> = {};
const as = (key: string, role: Role) => { getSessionMock.mockReset(); getSessionMock.mockResolvedValue({ userId: ids[key], name: key, role }); };
const patch = (id: string, body: object) =>
  hkPatch(new NextRequest("http://x", { method: "PATCH", body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --schema prisma/schema.prisma", { env: { ...process.env }, stdio: "pipe" });
  const user = async (k: string, role: string, extra: Record<string, unknown> = {}) => {
    ids[k] = (await prisma.user.create({ data: { email: `${k}@x.test`, name: `${k} Test`, passwordHash: "x", role, ...extra } })).id;
  };
  await user("vz", "room_attendant", { hkType: "VOLLZEIT" });
  await user("tz", "room_attendant", { hkType: "TEILZEIT" });
  await user("sup3", "supervisor", { assignedFloors: "3" });
  await user("dm", "duty_manager"); await user("fo", "front_office");
  for (const n of ["501", "502", "503", "504", "505"]) {
    ids[`r${n}`] = (await prisma.room.create({ data: { number: n, floor: 5, section: "5A", type: "STANDARD", status: "CLEAN" } })).id;
  }
}, 60_000);
afterAll(async () => {
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

describe("PATCH /api/housekeepers/[id] — Schichtende", () => {
  it("Supervisor setzt „heute bis“ für den Betriebstag; leeren setzt zurück; Housekeeper darf nicht", async () => {
    as("sup3", "supervisor");
    expect((await patch(ids.tz, { shiftEndToday: "11:00" })).status).toBe(200);
    let u = await prisma.user.findUniqueOrThrow({ where: { id: ids.tz } });
    expect(u.shiftEndToday).toBe("11:00");
    expect(u.shiftEndOn).toBe(berlinToday());

    expect((await patch(ids.tz, { shiftEndToday: "25:00" })).status).toBe(400);
    expect((await patch(ids.tz, { shiftEndToday: "" })).status).toBe(400);

    expect((await patch(ids.tz, { shiftEndToday: null })).status).toBe(200);
    u = await prisma.user.findUniqueOrThrow({ where: { id: ids.tz } });
    expect(u.shiftEndToday).toBeNull();
    expect(u.shiftEndOn).toBeNull();

    as("dm", "duty_manager");
    expect((await patch(ids.tz, { shiftEnd: "14:30" })).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: ids.tz } })).shiftEnd).toBe("14:30");

    as("vz", "room_attendant");
    expect((await patch(ids.tz, { shiftEndToday: "09:00" })).status).toBe(403);
    // Logbuch nur mit Feldnamen, nie mit Werten
    const logs = await prisma.auditLog.findMany({ where: { action: "HK_PROFILE_UPDATED" } });
    expect(logs.length).toBeGreaterThan(0);
    for (const l of logs) expect(l.meta ?? "").not.toMatch(/\d\d:\d\d/);
  });
});

describe("Team-Schritt (getTeamState) rechnet mit dem Schichtende", () => {
  it("„heute bis 11:00“ begrenzt das Zimmer-Ziel der Teilzeitkraft; Standard gilt an anderen Tagen", async () => {
    const today = berlinToday();
    await prisma.user.update({ where: { id: ids.tz }, data: { shiftEnd: null, shiftEndToday: "11:00", shiftEndOn: today } });
    const st = await getTeamState(today);
    const tz = st.members.hk.find((h) => h.id === ids.tz)!;
    const vz = st.members.hk.find((h) => h.id === ids.vz)!;
    // Arbeitsbeginn 8 Uhr, 40 min/Credit, Ø 1 Credit → bis 11:00 passen 4 Zimmer
    expect(tz).toMatchObject({ shiftEnd: "11:00", shiftEndIsToday: true, roomsHi: 4, roomsLo: 3, target: 4 });
    expect(vz).toMatchObject({ shiftEnd: null, shiftEndIsToday: false, roomsHi: 11 });

    // anderer Tag: „heute bis“ gilt nicht, ohne Standard kein Ende → volles Teilzeit-Band
    const other = await getTeamState("2026-12-24");
    expect(other.members.hk.find((h) => h.id === ids.tz)).toMatchObject({ shiftEnd: null, shiftEndIsToday: false, roomsHi: 7 });
  });
});

describe("Ticker runEscalations (F10)", () => {
  const D = "2026-12-01";
  const at = (hhmm: string) => berlinToUtc(D, hhmm);

  it("Etage ohne Supervisor: Rückstau und „gefährdet“ an alle Supervisoren, „überfällig“ an den DM — ohne Doppel je Lauf", async () => {
    await prisma.notification.deleteMany();
    await prisma.room.update({ where: { id: ids.r501 }, data: { status: "DIRTY" } });
    await prisma.room.updateMany({ where: { id: { in: [ids.r502, ids.r503, ids.r504, ids.r505] } }, data: { status: "CLEAN" } });
    await prisma.room.create({ data: { number: "506", floor: 5, section: "5A", type: "STANDARD", status: "CLEAN" } });
    await prisma.arrival.create({ data: { roomId: ids.r501, guestName: "Erfundener", eta: at("14:00"), createdById: ids.fo } });

    await runEscalations(at("14:05"));
    await runEscalations(at("14:06")); // gleiche Stufe/30-Min-Fenster → keine zweite Meldung

    const backlog = await prisma.notification.findMany({ where: { type: "RELEASE_QUEUE_BACKLOG" } });
    expect(backlog).toHaveLength(1);
    expect(backlog[0]).toMatchObject({ targetRole: "supervisor", targetUserId: null });

    const risk = await prisma.notification.findMany({ where: { type: "ETA_AT_RISK" } });
    expect(risk.map((n) => `${n.targetRole}:${n.targetUserId}`)).toEqual(["supervisor:null"]);
    expect(risk[0].level).toBe("critical");

    const overdue = await prisma.notification.findMany({ where: { type: "ETA_OVERDUE" } });
    expect(overdue).toHaveLength(1);
    expect(overdue[0]).toMatchObject({ targetRole: "duty_manager", targetUserId: null, level: "critical" });
    expect(overdue[0].message).toContain("Etage 5 · Supervisor —");

    // nächste Stufe (15 Min) → je eine neue Meldung
    await runEscalations(at("14:16"));
    expect(await prisma.notification.count({ where: { type: "ETA_OVERDUE" } })).toBe(2);
    for (const n of await prisma.notification.findMany()) expect(n.message).not.toContain("Erfundener");

    // freigegeben → Ende der Wiederholung
    await prisma.room.update({ where: { id: ids.r501 }, data: { status: "INSPECTED" } });
    await runEscalations(at("14:31"));
    expect(await prisma.notification.count({ where: { type: "ETA_OVERDUE" } })).toBe(2);
  });
});

describe("„Verwaist“ erreicht Zimmerfenster und Glas-Liste", () => {
  it("LiveRoomModal reicht `orphaned` aus /detail an das Zimmerfenster weiter; Glas-Supervisor-Liste zeigt es", () => {
    const modal = readFileSync("src/components/lists/LiveRoomModal.tsx", "utf8");
    expect(modal).toMatch(/orphaned:\s*room\.orphaned/);
    const list = readFileSync("src/components/lists/SupervisorList.tsx", "utf8");
    expect(list).toMatch(/room\.orphaned[\s\S]{0,120}orphaned\.sick/);
  });
});
