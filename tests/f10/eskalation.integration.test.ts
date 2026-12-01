import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * F10 „Eskalation & verwaiste Zimmer“ (Simulation v3, Tag 1): Anreise-Eskalation, Rückstau je Etage, verwaiste Zimmer
 * (krank/Schichtende), Gast-DND-Ablauf, Planungsband. Zeit immer explizit (= Simulationsuhr), nie die echte Uhr.
 * Wegwerf-DB (SQLite), erfundene Namen.
 */
const { dir, url } = vi.hoisted(() => {
  const fs = require("node:fs") as typeof import("node:fs");
  const os = require("node:os") as typeof import("node:os");
  const p = require("node:path") as typeof import("node:path");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "stayclean-f10-"));
  return { dir: d, url: `file:${p.join(d, "test.db")}` };
});
vi.mock("@/lib/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/realtime", () => ({ broadcast: vi.fn(), emitTo: vi.fn() }));

import { prisma } from "@/lib/db";
import { berlinToUtc } from "@/lib/dayplan/time";
import { getSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS, type SettingsShape } from "@/lib/domain";
import { dndWindowEnd, escalateArrivals, escalateBacklog, expireGuestDnd, remindOrphaned, warnShiftEnd } from "@/lib/notify/opsAlerts";
import { loadOrphanedRooms, orphanReasonFor, personalShiftEnd } from "@/lib/rooms/orphaned";
import { hkPlanBand } from "@/lib/autoplan/load";
import { markers } from "@/lib/lists/rowLabels";
import { roomWindowFlags } from "@/lib/ui/roomWindow";

const D = "2026-12-01"; // erfundener Betriebstag
const at = (hhmm: string) => berlinToUtc(D, hhmm);
const GUEST = "Gastmann"; // erfundener Nachname; darf in keiner Meldung stehen
const ids: Record<string, string> = {};
let s: SettingsShape;

const notes = (type: string) => prisma.notification.findMany({ where: { type }, orderBy: { createdAt: "asc" } });
async function reset() {
  await prisma.notification.deleteMany();
  await prisma.arrival.deleteMany();
  await prisma.guestRequest.deleteMany();
  await prisma.room.updateMany({ data: { status: "INSPECTED", assignedToId: null, assignedOn: null } });
  await prisma.user.updateMany({ data: { sickDate: null, absentDate: null, shiftEnd: null, shiftEndToday: null, shiftEndOn: null } });
}
const noGuestName = async () => {
  for (const x of await prisma.notification.findMany()) expect(`${x.message} ${x.messageVars ?? ""}`).not.toContain(GUEST);
};

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --schema prisma/schema.prisma", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  const user = async (k: string, role: string, extra: Record<string, unknown> = {}) => {
    ids[k] = (await prisma.user.create({ data: { email: `${k}@x.test`, name: `${k} Test`, passwordHash: "x", role, ...extra } })).id;
  };
  await user("hkA", "room_attendant"); await user("hkB", "room_attendant"); await user("hkC", "room_attendant");
  await user("sup3", "supervisor", { assignedFloors: "3" }); await user("sup4", "supervisor", { assignedFloors: "4" });
  await user("dm", "duty_manager"); await user("fo", "front_office");
  for (const n of ["301", "302", "303", "304", "305", "306", "310", "311", "312"]) {
    ids[`r${n}`] = (await prisma.room.create({ data: { number: n, floor: 3, section: "3A", type: "STANDARD", status: "INSPECTED" } })).id;
  }
  for (const n of ["401", "402", "403", "404", "405"]) {
    ids[`r${n}`] = (await prisma.room.create({ data: { number: n, floor: 4, section: "4A", type: "STANDARD", status: "INSPECTED" } })).id;
  }
  s = await getSettings();
}, 60_000);
afterAll(async () => {
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

describe("V3-A1-01 Anreise-Eskalation", () => {
  it("„gefährdet“ wiederholt je Intervall bis zur Freigabe, ab ETA „überfällig“ dringend an den DM", async () => {
    await reset();
    await prisma.room.update({ where: { id: ids.r301 }, data: { status: "DIRTY" } });
    await prisma.arrival.create({ data: { roomId: ids.r301, guestName: GUEST, eta: at("14:00"), createdById: ids.fo } });
    expect(s.etaRepeatMinutes).toBe(15);

    await escalateArrivals(at("13:10"), s); // Warnfenster ab 13:15 (45 Min) → noch nichts
    expect(await notes("ETA_AT_RISK")).toHaveLength(0);
    await escalateArrivals(at("13:16"), s);
    const first = await notes("ETA_AT_RISK");
    expect(first.map((n) => n.targetUserId)).toEqual([ids.sup3]); // Supervisor der Etage, kein DM (kein VIP)
    await escalateArrivals(at("13:25"), s); // gleiche Stufe → keine zweite Meldung
    expect(await notes("ETA_AT_RISK")).toHaveLength(1);
    await escalateArrivals(at("13:31"), s); // 15 Min später → Wiederholung
    expect(await notes("ETA_AT_RISK")).toHaveLength(2);

    expect(await notes("ETA_OVERDUE")).toHaveLength(0);
    await escalateArrivals(at("14:00"), s);
    const overdue = await notes("ETA_OVERDUE");
    expect(overdue).toHaveLength(1);
    expect(overdue[0]).toMatchObject({ targetRole: "duty_manager", level: "critical", roomId: ids.r301 });
    expect(overdue[0].message).toBe("Anreise überfällig: Zimmer 301 · ETA 14:00 · Etage 3 · Supervisor sup3 Test");
    await escalateArrivals(at("14:10"), s);
    expect(await notes("ETA_OVERDUE")).toHaveLength(1);
    await escalateArrivals(at("14:15"), s);
    expect(await notes("ETA_OVERDUE")).toHaveLength(2);

    // Freigabe → erledigt sich von selbst: keine weiteren Meldungen
    await prisma.room.update({ where: { id: ids.r301 }, data: { status: "INSPECTED" } });
    const before = await prisma.notification.count();
    await escalateArrivals(at("14:31"), s);
    await escalateArrivals(at("15:01"), s);
    expect(await prisma.notification.count()).toBe(before);
    await noGuestName();
  });

  it("VIP-Anreise: DM schon bei „gefährdet“", async () => {
    await reset();
    await prisma.room.update({ where: { id: ids.r401 }, data: { status: "DIRTY" } });
    await prisma.arrival.create({ data: { roomId: ids.r401, guestName: GUEST, eta: at("14:00"), vip: true, createdById: ids.fo } });
    await escalateArrivals(at("13:20"), s);
    const list = await notes("ETA_AT_RISK");
    expect(list.map((n) => n.targetRole).sort()).toEqual(["duty_manager", "supervisor"]);
    expect(list.find((n) => n.targetRole === "supervisor")?.targetUserId).toBe(ids.sup4);
    await noGuestName();
  });
});

describe("V3-A1-09 Freigabe-Rückstau je Etage", () => {
  it("meldet je Supervisor nur seine Etage; Anreise-Zimmer im Rückstau → auch DM", async () => {
    await reset();
    await prisma.room.updateMany({ where: { number: { in: ["301", "302", "303", "304", "305"] } }, data: { status: "CLEAN" } });
    await prisma.room.updateMany({ where: { number: { in: ["401", "402", "403", "404", "405"] } }, data: { status: "CLEAN" } });
    await prisma.arrival.create({ data: { roomId: ids.r403, guestName: GUEST, eta: at("15:00"), createdById: ids.fo } });
    await escalateBacklog(at("07:30"), s); // vor Arbeitsbeginn: nichts
    expect(await notes("RELEASE_QUEUE_BACKLOG")).toHaveLength(0);
    await escalateBacklog(at("10:00"), s);
    const list = await notes("RELEASE_QUEUE_BACKLOG");
    const sup3 = list.find((n) => n.targetUserId === ids.sup3)!;
    const sup4 = list.find((n) => n.targetUserId === ids.sup4)!;
    expect(sup3.message).toContain("Etage 3");
    expect(sup3.message).not.toContain("Etage 4");
    expect(sup4.message).toContain("Etage 4");
    const dm = list.filter((n) => n.targetRole === "duty_manager");
    expect(dm).toHaveLength(1);
    expect(dm[0].message).toContain("403");
    expect(list).toHaveLength(3);
    await escalateBacklog(at("10:10"), s); // gleiches 30-Min-Fenster
    expect(await notes("RELEASE_QUEUE_BACKLOG")).toHaveLength(3);
    await noGuestName();
  });
});

describe("V3-A1-09 Rückstau: Etage mit zwei Supervisoren", () => {
  it("DM bekommt „Anreise im Rückstau“ nur einmal", async () => {
    await reset();
    await prisma.user.update({ where: { id: ids.sup4 }, data: { assignedFloors: "3,4" } });
    try {
      await prisma.room.updateMany({ where: { number: { in: ["301", "302", "303", "304", "305"] } }, data: { status: "CLEAN" } });
      await prisma.arrival.create({ data: { roomId: ids.r303, guestName: GUEST, eta: at("15:00"), createdById: ids.fo } });
      await escalateBacklog(at("10:00"), s);
      const list = await notes("RELEASE_QUEUE_BACKLOG");
      expect(list.filter((n) => n.targetRole === "supervisor")).toHaveLength(2);
      const dm = list.filter((n) => n.targetRole === "duty_manager");
      expect(dm).toHaveLength(1);
      expect(dm[0].message).toContain("5 Zimmer");
      expect(dm[0].message).toContain("303");
      await noGuestName();
    } finally {
      await prisma.user.update({ where: { id: ids.sup4 }, data: { assignedFloors: "4" } });
    }
  });
});

describe("V3-A1-02 Krankmeldung → verwaist + Erinnerung", () => {
  it("offene Zimmer der kranken Kraft sind verwaist, Erinnerung alle 30 Min bis umverteilt — keine Auto-Umverteilung", async () => {
    await reset();
    await prisma.user.update({ where: { id: ids.hkA }, data: { sickDate: D, absentDate: D } });
    await prisma.room.updateMany({ where: { number: { in: ["310", "311"] } }, data: { status: "DIRTY", assignedToId: ids.hkA, assignedOn: D } });
    await prisma.room.update({ where: { id: ids.r312 }, data: { status: "CLEAN", assignedToId: ids.hkA, assignedOn: D } }); // fertig = nicht verwaist

    const o = await loadOrphanedRooms(D, at("09:00"));
    expect(o.map((x) => [x.number, x.reason])).toEqual([["310", "SICK"], ["311", "SICK"]]);

    await remindOrphaned(at("09:00"), s);
    let list = await notes("ROOMS_ORPHANED");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ targetUserId: ids.sup3, level: "warning" });
    expect(list[0].message).toContain("310, 311");
    await remindOrphaned(at("09:20"), s);
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(1);
    await remindOrphaned(at("09:30"), s);
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(2);

    // nichts wurde automatisch umverteilt
    expect((await prisma.room.findUnique({ where: { id: ids.r310 } }))?.assignedToId).toBe(ids.hkA);

    // Supervisor verteilt um → Kennzeichen weg, keine Erinnerung mehr
    await prisma.room.updateMany({ where: { number: { in: ["310", "311"] } }, data: { assignedToId: ids.hkB } });
    expect(await loadOrphanedRooms(D, at("10:00"))).toHaveLength(0);
    await remindOrphaned(at("10:30"), s);
    list = await notes("ROOMS_ORPHANED");
    expect(list).toHaveLength(2);
  });

  it("neu verwaistes Zimmer → sofort erinnern, nicht erst nach 30 Min", async () => {
    await reset();
    await prisma.user.update({ where: { id: ids.hkA }, data: { sickDate: D, absentDate: D } });
    await prisma.room.update({ where: { id: ids.r310 }, data: { status: "DIRTY", assignedToId: ids.hkA, assignedOn: D } });
    await remindOrphaned(at("09:00"), s);
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(1);
    await remindOrphaned(at("09:05"), s); // nichts Neues → wartet
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(1);
    await prisma.room.update({ where: { id: ids.r311 }, data: { status: "DIRTY", assignedToId: ids.hkA, assignedOn: D } });
    await remindOrphaned(at("09:10"), s); // 311 kam dazu → sofort
    const list = await notes("ROOMS_ORPHANED");
    expect(list).toHaveLength(2);
    expect(list[1].message).toContain("310, 311");
    await remindOrphaned(at("09:20"), s); // gleiche Zimmer → wieder Intervall
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(2);
  });

  it("Kennzeichen in Liste und Zimmerfenster", () => {
    expect(markers({ kind: "STAYOVER", vip: false, dnd: false, laundry: false, orphaned: "SICK", number: "310" })[0]).toBe("ORPHANED");
    expect(markers({ kind: "STAYOVER", vip: false, dnd: false, laundry: false, orphaned: null, number: "310" })).not.toContain("ORPHANED");
    expect(roomWindowFlags({ isCheckoutToday: false, defects: 0, shown: "dirty" as never, orphaned: true })[0]).toBe("orphaned");
  });
});

describe("V3-A1-03 persönliches Schichtende", () => {
  it("Tages-Abweichung vor Standard; nach dem Ende → verwaist", () => {
    expect(personalShiftEnd({ shiftEnd: "14:00" }, D)).toBe("14:00");
    expect(personalShiftEnd({ shiftEnd: "14:00", shiftEndToday: "11:30", shiftEndOn: D }, D)).toBe("11:30");
    expect(personalShiftEnd({ shiftEnd: "14:00", shiftEndToday: "11:30", shiftEndOn: "2026-11-30" }, D)).toBe("14:00");
    expect(orphanReasonFor({ shiftEnd: "13:00" }, D, at("12:59"))).toBeNull();
    expect(orphanReasonFor({ shiftEnd: "13:00" }, D, at("13:00"))).toBe("SHIFT_END");
  });

  it("30 Min vor Schichtende: offene Zimmer an den Supervisor (einmal); ab Ende verwaist + Erinnerung", async () => {
    await reset();
    await prisma.user.update({ where: { id: ids.hkC }, data: { shiftEnd: "13:00" } });
    await prisma.room.updateMany({ where: { number: { in: ["304", "305"] } }, data: { status: "DIRTY", assignedToId: ids.hkC, assignedOn: D } });
    await warnShiftEnd(at("12:29"), s);
    expect(await notes("SHIFT_END_SOON")).toHaveLength(0);
    await warnShiftEnd(at("12:31"), s);
    const list = await notes("SHIFT_END_SOON");
    expect(list).toHaveLength(1);
    expect(list[0].targetUserId).toBe(ids.sup3);
    expect(list[0].message).toContain("13:00");
    expect(list[0].message).toContain("304, 305");
    await warnShiftEnd(at("12:45"), s);
    expect(await notes("SHIFT_END_SOON")).toHaveLength(1);

    expect(await loadOrphanedRooms(D, at("12:59"))).toHaveLength(0);
    expect((await loadOrphanedRooms(D, at("13:00"))).map((o) => o.reason)).toEqual(["SHIFT_END", "SHIFT_END"]);
    await remindOrphaned(at("13:00"), s);
    expect(await notes("ROOMS_ORPHANED")).toHaveLength(1);
  });

  it("Planung: Kapazität bis zum persönlichen Ende (Teilzeit bis 11:00 → 3 Zimmer bei Ø 1,2 Credits)", () => {
    const base = hkPlanBand({ hkType: "TEILZEIT", dailyTarget: null }, DEFAULT_SETTINGS, 1.2, D);
    expect(base.roomsHi).toBe(7);
    const short = hkPlanBand({ hkType: "TEILZEIT", dailyTarget: null, shiftEnd: "11:00" }, DEFAULT_SETTINGS, 1.2, D);
    // 8:00–11:00 = 180 Min ÷ (1,2 × 40) = 3,75 → 3 Zimmer
    expect(short).toMatchObject({ roomsHi: 3, roomsLo: 2, cap: 3 });
  });
});

describe("Fairness: Vollzeit gleiches Credit-Ziel ± Toleranz", () => {
  it("abweichendes persönliches Tagesziel ändert nur die Zimmerzahl, nicht das Credit-Band", () => {
    const a = hkPlanBand({ hkType: "VOLLZEIT", dailyTarget: 14 }, DEFAULT_SETTINGS, 1.2, D);
    const b = hkPlanBand({ hkType: "VOLLZEIT", dailyTarget: 12 }, DEFAULT_SETTINGS, 1.2, D);
    const c = hkPlanBand({ hkType: "VOLLZEIT", dailyTarget: null }, DEFAULT_SETTINGS, 1.2, D);
    expect([a.lo, a.hi]).toEqual([c.lo, c.hi]);
    expect([b.lo, b.hi]).toEqual([c.lo, c.hi]);
    expect(c.hi - c.lo).toBeCloseTo(2 * DEFAULT_SETTINGS.creditTolerance);
    expect(a.roomsHi).toBe(14);
    expect(a.cap).toBe(DEFAULT_SETTINGS.roomsPerAttendantMax); // F9 N2 bleibt: feste Obergrenze
  });
});

describe("V3-A1-06 Gast-DND läuft ab", () => {
  it("Fenster-Ende je Wahl; „Jetzt“/„bis auf Weiteres“ enden nicht von selbst", () => {
    expect(dndWindowEnd("TWO_HOURS", at("09:00"))?.toISOString()).toBe(at("11:00").toISOString());
    expect(dndWindowEnd("MORNING", at("09:00"))?.toISOString()).toBe(at("12:00").toISOString());
    expect(dndWindowEnd("UNTIL_FURTHER", at("09:00"))).toBeNull();
    expect(dndWindowEnd("NOW", at("09:00"))).toBeNull();
  });

  it("nach 2 Stunden geschlossen, kurze Meldung an HK und Supervisor", async () => {
    await reset();
    await prisma.room.update({ where: { id: ids.r306 }, data: { status: "DIRTY", assignedToId: ids.hkB, assignedOn: D } });
    const dnd = await prisma.guestRequest.create({ data: { roomId: ids.r306, kind: "DND", detail: JSON.stringify({ window: "TWO_HOURS", since: at("09:00").toISOString() }) } });
    const keep = await prisma.guestRequest.create({ data: { roomId: ids.r302, kind: "DND", detail: JSON.stringify({ window: "UNTIL_FURTHER", since: at("09:00").toISOString() }) } });
    await expireGuestDnd(at("10:59"));
    expect((await prisma.guestRequest.findUnique({ where: { id: dnd.id } }))?.status).toBe("RECEIVED");
    await expireGuestDnd(at("11:00"));
    expect((await prisma.guestRequest.findUnique({ where: { id: dnd.id } }))?.status).toBe("DONE");
    expect((await prisma.guestRequest.findUnique({ where: { id: keep.id } }))?.status).toBe("RECEIVED");
    const sup = await notes("DND_EXPIRED");
    // F12b (Simon 3): Supervisor der Etage + eine Meldung an den Duty Manager (ohne Ziel-Person, Rolle duty_manager)
    expect(sup.map((n) => n.targetUserId).sort()).toEqual([ids.sup3, null].sort());
    expect(sup.find((n) => n.targetUserId === null)?.targetRole).toBe("duty_manager");
    const hk = await prisma.notification.findMany({ where: { targetUserId: ids.hkB } });
    expect(hk).toHaveLength(1);
    expect(hk[0].message).toContain("306");
    await expireGuestDnd(at("11:30")); // schon geschlossen → keine zweite Meldung
    expect(await notes("DND_EXPIRED")).toHaveLength(2); // Supervisor + Duty Manager, je einmal
    expect(await prisma.auditLog.count({ where: { action: "GUEST_DND_EXPIRED" } })).toBe(1);
    await noGuestName();
  });
});
