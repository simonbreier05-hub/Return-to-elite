/**
 * Offline-Selbsttest des Runners (kein Netz außer 127.0.0.1-Mock): npx tsx scripts/simulation/v3/selftest.ts
 * Prüft Argumente, Kartenformat, .env-Suche, Zimmerzeiten, HTTP-Sitzung (Cookie, Backoff, Befund bei 403), Uhr-Hochrechnung,
 * HK-Agent gegen eine Mock-Liste (DND überspringen, beginnen, fertig, Pause), Datenschutz (keine Fehlertexte im Protokoll).
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { Ausgabe, findeEnvDatei, isoAm, parseEnv, hm, wuerfel } from "./lib/basis";
import { Sitzung, type Kontext } from "./lib/http";
import { SimUhr } from "./lib/uhr";
import { ladeBelegung, zimmerMinuten } from "./lib/zeiten";
import { HK_PROFILE, HkAgent } from "./lib/hk";
import { abreisePlan } from "./lib/akteure";
import { karte, parseArgs } from "./runner";

let n = 0;
const ok = (name: string) => { n++; console.log(`  ✓ ${name}`); };

async function main() {
  // Argumente
  const a = parseArgs(["1", "--trocken", "--faktor", "6", "--von", "09:00", "--bis", "12:00", "--ohne-karten"]);
  assert.deepEqual(a, { tag: 1, trocken: true, faktor: 6, von: "09:00", bis: "12:00", ohneKarten: true });
  assert.throws(() => parseArgs(["2"]));
  assert.throws(() => parseArgs(["1", "--von", "9"]));
  ok("Argumente");

  // Karte exakt nach Drehbuch
  const k = karte(3, "09:00", "S", "A").split("\n");
  assert.ok(k.includes("SIMON-KARTE 3 · Mo 07.12. 09:00 · Uhr pausiert"));
  assert.ok(k.includes("Befehle: w weiter · p Pause · F <Text> Fehler · R1–R3 <Text> Reibung (3 = stark) · I <Text> Idee · ? Status"));
  assert.ok(k.includes("Wenn fertig: w"));
  ok("Kartenformat");

  // .env-Suche
  const tmp = mkdtempSync(path.join(os.tmpdir(), "simv3-"));
  writeFileSync(path.join(tmp, "e.env"), "# x\nSIM_BASE_URL=\"http://127.0.0.1:1/\"\nSIM_CONTROL_TOKEN=abc\n");
  process.env.SIM_ENV_FILE = path.join(tmp, "e.env");
  assert.equal(findeEnvDatei(), path.join(tmp, "e.env"));
  assert.deepEqual(parseEnv(readFileSync(path.join(tmp, "e.env"), "utf8")), { SIM_BASE_URL: "http://127.0.0.1:1/", SIM_CONTROL_TOKEN: "abc" });
  delete process.env.SIM_ENV_FILE;
  ok(".env.simulation-Suche");

  // Zeit
  assert.equal(hm(Date.parse(isoAm("07:00"))), "07:00");
  assert.equal(wuerfel("x"), wuerfel("x"));
  ok("Zeit/Seed");

  // Zimmerzeiten
  const bel = ladeBelegung();
  const z430 = zimmerMinuten(bel, { nummer: "430", art: "SAME_DAY_TURN", level: 3, hk: "Anna", etageVorher: 4, etage: 4 });
  // 45×1,75 = 78,75 + VIP 15 + Weg 2 = 95,75 ± 20 %
  assert.ok(z430.min >= 76 && z430.min <= 115, `430: ${z430.min}`);
  const bl = [...bel.zimmer.values()].find((x) => x.status === "Bleiber" && x.credit === 1 && !x.vip && !x.waeschewechsel && !x.allergikerZimmer && !x.allergieGast)!;
  const t1 = zimmerMinuten(bel, { nummer: bl.nummer, art: "STAYOVER", level: 1, hk: "Jana", etageVorher: 1, etage: 2 });
  // (25 + 2 + 5) × 1,25 = 40 ± 20 %
  assert.ok(t1.min >= 32 && t1.min <= 48, `Bleiber L1: ${t1.min}`);
  const plan = abreisePlan(bel);
  assert.equal(plan.length, 25);
  assert.equal(plan.find((p) => p.nummer === "317")!.um, 14 * 60);
  assert.ok(plan.filter((p) => p.um >= 600 && p.um < 720).length >= 10, "Spitze 10–12");
  ok(`Zimmerzeiten (430 = ${z430.min} Min, Bleiber L1 = ${t1.min} Min) und Check-out-Plan`);

  // Mock-Server
  let simMs = Date.parse(isoAm("09:10"));
  const state = { status: "DIRTY", pauses: 0, fails: 2, statusCalls: [] as string[] };
  const rooms = [
    { id: "r214", number: "214", floor: 2, status: "DIRTY", kind: "STAYOVER", dnd: true, guest: { name: "Geheim Gast" } },
    { id: "r215", number: "215", floor: 2, status: "DIRTY", kind: "STAYOVER", dnd: false, laundry: true, guest: { name: "Geheim Gast" } },
  ];
  const srv = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    let body = ""; for await (const c of req) body += c;
    const send = (s: number, j: unknown, h: Record<string, string> = {}) => { res.writeHead(s, { "content-type": "application/json", ...h }); res.end(JSON.stringify(j)); };
    const u = req.url ?? "";
    if (u === "/flaky") { if (state.fails-- > 0) return send(503, {}); return send(200, { ok: true }); }
    if (u === "/api/auth/dev-login" && req.method === "POST") return send(200, { ok: true }, { "set-cookie": "stayclean_session=tok123; Path=/; HttpOnly" });
    if (u === "/api/forbidden") return send(403, { error: "Gast Max Mustermann", code: "NO_PERMISSION" });
    if (u === "/api/sim/clock" && req.method === "GET") return send(200, { active: true, state: { simAnker: simMs, echtAnker: Date.now(), faktor: 60, pausiert: false }, serverEcht: Date.now(), simNow: simMs });
    if (u === "/api/lists/housekeeper") {
      assert.equal(req.headers.cookie, "stayclean_session=tok123");
      return send(200, { progress: { total: 2, done: rooms.filter((r) => r.status === "CLEAN").length, creditsTotal: 2, creditsDone: 0 }, rooms: rooms.map((r) => ({ ...r })) });
    }
    const m = /^\/api\/rooms\/(\w+)\/status$/.exec(u);
    if (m) {
      const b = JSON.parse(body); state.statusCalls.push(`${m[1]}:${b.status}${b.laundryChanged ? "+W" : ""}`);
      const r = rooms.find((x) => x.id === m[1])!;
      if (r.dnd) return send(409, { error: "DND von Gast Mustermann", code: "GUEST_DND_ACTIVE" });
      r.status = b.status; return send(200, { ok: true });
    }
    if (u === "/api/work/pause") { state.pauses++; return send(200, { ok: true }); }
    send(404, { error: "nope" });
  });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  const base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
  const out = path.join(tmp, "out");
  const aus = new Ausgabe(out);
  const ctx: Kontext = { base, aus, zeit: () => hm(simMs) };

  const s = new Sitzung(ctx, "Anna");
  assert.ok(await s.login("a@b"));
  assert.equal(s.cookie, "stayclean_session=tok123");
  const fl = await s.req("GET", "/flaky");
  assert.equal(fl.status, 200);
  ok("Sitzung: Cookie aus Schnell-Login, Wiederholung bei 503");
  const f = await s.req("GET", "/api/forbidden", { zimmer: "101" });
  assert.equal(f.status, 403);
  const befunde = readFileSync(path.join(out, "befunde-roh.md"), "utf8");
  assert.match(befunde, /403/);
  assert.doesNotMatch(befunde, /Mustermann/);
  ok("403 → Befund-Kandidat, ohne Fehlertext der App");

  const uhr = new SimUhr(ctx, "tok");
  await uhr.hole();
  const j0 = uhr.jetzt();
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(uhr.jetzt() - j0 >= 60 * 150, "Hochrechnung ×60");
  ok("Uhr-Hochrechnung");

  // HK-Agent
  const anna = new HkAgent(HK_PROFILE[0], s, bel);
  await anna.takt(simMs);
  assert.equal(anna.zustand, "arbeitet");
  assert.equal(anna.zimmer?.number, "215"); // 214 DND übersprungen
  simMs = anna.fertigUm + 1;
  await anna.takt(simMs);
  assert.equal(anna.zustand, "frei");
  assert.deepEqual(state.statusCalls, ["r215:IN_PROGRESS", "r215:CLEAN+W"]);
  ok("HK: DND überspringen, beginnen, fertig mit Wäschewechsel");
  // Pause mitten im Zimmer
  rooms[1].status = "DIRTY";
  simMs = Date.parse(isoAm("11:50"));
  anna.naechsteAbfrage = 0;
  await anna.takt(simMs);
  assert.equal(anna.zustand, "arbeitet");
  simMs = Date.parse(isoAm("12:00"));
  await anna.takt(simMs);
  assert.equal(anna.zustand, "pause");
  simMs = Date.parse(isoAm("12:30"));
  await anna.takt(simMs);
  assert.equal(anna.zustand, "arbeitet");
  assert.equal(state.pauses, 2);
  ok("HK: Pause 12:00–12:30 über Zimmer-Pause (pause/resume)");

  await new Sitzung(ctx, "Gast").req("POST", "/api/guest/r/GEHEIMCODE123/dnd", { body: {}, zimmer: "214" });
  const prot = readFileSync(path.join(out, "protokoll.md"), "utf8");
  assert.doesNotMatch(prot, /Geheim|Mustermann|GEHEIMCODE/);
  assert.match(prot, /\/api\/guest\/r\/:code\/dnd/);
  assert.match(prot, /^\d\d:\d\d \| Anna \| POST \/api\/rooms\/r215\/status \| 200 \| 215 \|/m);
  ok("Protokollzeilen im Format, ohne Gastnamen");

  srv.close();
  console.log(`\nSelbsttest grün: ${n} Prüfungen.`);
}

main().catch((e) => { console.error("Selbsttest ROT:", e); process.exit(1); });
