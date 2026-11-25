/**
 * StayClean-Simulation v3 · Block A · Tag 1 (Mo 07.12.2026) — Runner
 *
 *   npm run sim:tag -- 1 [--trocken] [--faktor N] [--von HH:MM] [--bis HH:MM] [--ohne-karten]
 *
 * Ziel (Preview oder lokal) und Uhr-Token kommen aus .env.simulation (SIM_BASE_URL, SIM_CONTROL_TOKEN):
 *   SIM_ENV_FILE → ./.env.simulation → Hauptordner des Repos (git rev-parse --git-common-dir). Token wird nie ausgegeben.
 * Ausgabe: docs/simulation/v3/tag1/ (mit --trocken: docs/simulation/v3/tag1/trocken/)
 *   protokoll.md · befunde-roh.md · messwerte.md · simon-feedback.md · zustand-ende.json
 *
 * Zeit: einzige Quelle ist GET /api/sim/clock. Planung 1:1, nach Planbestätigung Faktor 3 (oder --faktor).
 * Jede Simon-Karte: POST pause → Karte → warten auf `w` → POST weiter.
 * Befehle (jederzeit): w weiter · p Pause an/aus · F <Text> Fehler · R1–R3 <Text> Reibung · I <Text> Idee · ? Status
 *
 * Grundsatz: Rollen handeln NUR über dieselben HTTP-Routen/Live-Ereignisse wie die echte Oberfläche, nie direkt in der DB.
 * 403/404/fehlender Weg → Befund-Kandidat (nicht umgangen). Keine Gastnamen im Protokoll (nur Zimmernummern, Fehler-Codes).
 *
 * ROUTEN (Aktion → Route · Rolle · Quelle in der App)
 *   Login je Rolle        → GET/POST /api/auth/dev-login {email}            · alle      · Schnell-Login (src/app/api/auth/dev-login)
 *   Uhr lesen/steuern     → GET/POST /api/sim/clock (x-sim-token)           · Regie     · src/app/api/sim/clock, scripts/sim-clock.mjs
 *   PDFs importieren      → POST /api/import/batches, …/:id/apply|reject, PUT /api/import/layout · DM · components/planung/useImportSession.ts
 *   Team / Etagen         → GET/PUT /api/planung/team, PUT /api/planung/floors · DM · components/planung/usePlanungFlow.ts
 *   Tagesplan / Vorschlag → POST /api/dayplan/merge, /api/autoplan/propose, /api/autoplan/confirm · DM · usePlanungFlow.ts
 *   Plan bestätigt?       → GET /api/import/status (plan.confirmed)         · DM        · Planungshub
 *   Krankmeldung          → POST /api/housekeepers/:id/absent {absent:true} · DM        · Team-Bildschirm
 *   Umverteilen           → GET /api/redistribution, POST /api/redistribution/:id {action:"confirm"} · DM · Supervisor-Karten
 *   Hand-Umverteilung     → POST /api/rooms/:id/assign {attendantId, confirmWarnings?} · Supervisor · usePlanningFloorPlan.ts
 *                           (Krankmeldung erzeugt absichtlich keinen Vorschlag – Planung L1, Regel 11)
 *   HK-Liste (Reihenfolge)→ GET /api/lists/housekeeper                      · HK        · src/app/attendant/view.tsx
 *   Zimmer beginnen/fertig→ POST /api/rooms/:id/status {IN_PROGRESS|CLEAN, laundryChanged} · HK · attendant/view.tsx
 *   Pause (nur Zimmer)    → POST /api/work/pause {ROOM, pause|resume, BREAK} · HK       · attendant/view.tsx
 *   Mangel melden         → POST /api/rooms/:id/defects (multipart)         · HK        · attendant/view.tsx
 *   Auftrag bearbeiten    → GET /api/workorders, PATCH /api/workorders/:id  · Technik   · Technik-Bildschirm
 *   Abnahme / Ablehnung   → GET /api/rooms, POST /api/rooms/:id/status {INSPECTED|PICKUP+note} · Supervisor · Supervisor-Board
 *   Check-out             → GET /api/front-office/departures, POST /api/rooms/:id/checkout · FO · FO-Abreisen
 *   Late Check-out        → PATCH /api/rooms/:id/late-checkout {time}       · FO        · FO-Abreisen
 *   VIP früher (Auto-DM)  → PATCH /api/arrivals/:id {eta, earlyCheckIn, neededNow} · DM · Ankünfte
 *   Check-in              → GET /api/arrivals, PATCH /api/arrivals/:id {status:"CHECKED_IN"} · FO · Ankünfte
 *   Gast-Code             → GET /api/rooms/guest-access                     · Supervisor· Gastzugang (QR/NFC)
 *   Gast DND / Reinigung  → POST /api/guest/r/:code/dnd {window} · …/clean-request {timing:"LATER",time} · Gast · Gastseite /g/r/:code
 *   Live-Kanal            → Socket.IO /socket.io (Cookie)                   · DM, Lucia · server.js / socketAuth.js
 * OHNE WEG IN DER APP (→ Befund-Kandidat): persönliche Pause ohne begonnenes Zimmer; Pausenende-Erinnerung; Teammeeting/Ansage;
 *   Nutzer anlegen (Besetzung über Seed-Nutzer).
 */
import readline from "node:readline";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { Ausgabe, TAG, TAG_LABEL, berlinTag, hm, isoAm, ladeZugang, minuten, schlaf, tagesMinute } from "./lib/basis";
import { Sitzung, type Kontext } from "./lib/http";
import { SimUhr } from "./lib/uhr";
import { LiveKanal } from "./lib/live";
import { ladeBelegung } from "./lib/zeiten";
import { HK_PROFILE, HkAgent } from "./lib/hk";
import { FrontOffice, Supervisor, Techniker, abreisePlan, gastCode } from "./lib/akteure";
import { handUmverteilen, importiere, plane, umverteilen } from "./lib/planung";

// ── Argumente ────────────────────────────────────────────────────────────────
export interface Args { tag: number; trocken: boolean; faktor: number; von: string | null; bis: string; ohneKarten: boolean }
export function parseArgs(argv: string[]): Args {
  const a: Args = { tag: 0, trocken: false, faktor: 3, von: null, bis: "17:31", ohneKarten: false };
  const hhmmOk = (s?: string) => !!s && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === "--trocken") a.trocken = true;
    else if (x === "--ohne-karten") a.ohneKarten = true;
    else if (x === "--faktor") { a.faktor = Number(argv[++i]); if (!(a.faktor >= 0.1 && a.faktor <= 120)) throw new Error("--faktor 0.1–120"); }
    else if (x === "--von") { a.von = argv[++i]; if (!hhmmOk(a.von)) throw new Error("--von HH:MM"); }
    else if (x === "--bis") { a.bis = argv[++i]; if (!hhmmOk(a.bis)) throw new Error("--bis HH:MM"); }
    else if (/^\d+$/.test(x)) a.tag = Number(x);
    else throw new Error(`Unbekanntes Argument: ${x}`);
  }
  if (a.tag !== 1) throw new Error("Nur Tag 1 ist umgesetzt: npm run sim:tag -- 1 [...]");
  return a;
}

// ── Karten ───────────────────────────────────────────────────────────────────
export function karte(n: number, zeit: string, situation: string, aufgabe: string): string {
  return [
    "",
    "════════════════════════════════════════════════════════════════════",
    `SIMON-KARTE ${n} · ${TAG_LABEL} ${zeit} · Uhr pausiert`,
    `Situation: ${situation}`,
    `Deine Aufgabe in der App: ${aufgabe}`,
    "Wenn fertig: w",
    "Befehle: w weiter · p Pause · F <Text> Fehler · R1–R3 <Text> Reibung (3 = stark) · I <Text> Idee · ? Status",
    "════════════════════════════════════════════════════════════════════",
  ].join("\n");
}

// ── Hauptprogramm ────────────────────────────────────────────────────────────
interface Ereignis { um: string; name: string; tu: () => Promise<void>; erledigt?: boolean }

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const zug = ladeZugang();
  if (!zug.baseUrl) throw new Error("SIM_BASE_URL fehlt (.env.simulation oder Umgebung).");
  if (!zug.token) throw new Error("SIM_CONTROL_TOKEN fehlt (.env.simulation oder Umgebung).");
  // SIM_AUSGABE: nur für lokale Tests (eigener Ordner statt docs/…)
  const outDir = process.env.SIM_AUSGABE ? path.resolve(process.env.SIM_AUSGABE) : path.resolve("docs/simulation/v3/tag1", args.trocken ? "trocken" : "");
  const log = (s: string) => console.log(s);
  const aus = new Ausgabe(outDir, log);
  const ctx: Kontext = { base: zug.baseUrl, aus, zeit: () => hm(uhr.jetzt()) };
  const uhr = new SimUhr(ctx, zug.token);
  const bel = ladeBelegung();

  log(`StayClean Sim v3 · Tag 1 · Ziel ${new URL(zug.baseUrl).host} · Zugang ${zug.datei ? path.basename(zug.datei) : "Umgebung"} · Ausgabe ${path.relative(process.cwd(), outDir)}`);
  const info = await uhr.hole();
  if (!info.active) throw new Error("Simulation auf dem Server nicht freigegeben (SIMULATION_MODE/SIM_ALLOWED) – Abbruch.");

  // ── Messwerte ──
  const mw = {
    planStartEcht: 0, planStartSim: "", planBestaetigtEcht: 0, planBestaetigtSim: "",
    listenRaus: "", live: [] as { meldung: string; ms: number | null }[], credits: "" as string,
    vip430: "", vip430Checkin: "", offen1730: "", lucia: "", erkannt: "",
  };
  const letzte: string[] = [];
  const merke = (s: string) => { letzte.push(`${hm(uhr.jetzt())} ${s}`); if (letzte.length > 12) letzte.shift(); };

  // ── Logins ──
  const anon = new Sitzung(ctx, "Regie");
  const devList = await anon.req("GET", "/api/auth/dev-login", { notiz: "Nutzerliste (Schnell-Login)" });
  if (!devList.ok) throw new Error(`Schnell-Login nicht verfügbar (HTTP ${devList.status}) – Abbruch.`);
  const users: { id: string; email: string; name: string; role: string }[] = devList.json.users ?? [];
  const finde = (name: string, rolle?: string) => users.find((u) => u.name === name && (!rolle || u.role === rolle));
  const anmelden = async (rolle: string, u: { email: string; id: string } | undefined) => {
    const s = new Sitzung(ctx, rolle);
    if (!u) { aus.befund(hm(uhr.jetzt()), "hoch", `Seed-Nutzer für ${rolle} fehlt`, "GET /api/auth/dev-login"); return s; }
    if (!(await s.login(u.email))) aus.befund(hm(uhr.jetzt()), "hoch", `Login ${rolle} fehlgeschlagen`, "POST /api/auth/dev-login");
    s.userId = u.id;
    return s;
  };
  const dmUser = users.find((u) => u.email === "manager@hotel.test") ?? finde("Diana Maier") ?? users.find((u) => u.role === "duty_manager");
  const dm = await anmelden("DM", dmUser);
  const sup = await anmelden("Supervisor", finde("Lukas Hoffmann"));
  const foSitz = await anmelden("FO", finde("Felix Ott"));
  const tech = await anmelden("Technik", finde("Erik Weber"));
  const hausmann = finde("Hans Bauer");
  const gast = new Sitzung(ctx, "Gast");
  const hks: HkAgent[] = [];
  for (const p of HK_PROFILE) {
    const u = finde(p.appName);
    const s = p.krank ? new Sitzung(ctx, p.rolle) : await anmelden(p.rolle, u);
    if (p.krank) s.userId = u?.id ?? null;
    hks.push(new HkAgent(p, s, bel));
  }
  const hk = (r: string) => hks.find((h) => h.p.rolle === r)!;

  // Level-Prüfung (nur lesen; Setzen ist Schritt 3 des DM)
  const hkl = await dm.req("GET", "/api/housekeepers", { notiz: "Level prüfen" });
  for (const p of HK_PROFILE) {
    const h = (hkl.json?.housekeepers ?? []).find((x: any) => x.name === p.appName);
    const soll = p.level === "trainee" ? null : p.level;
    if (h && soll != null && h.hkLevel != null && Number(h.hkLevel) !== soll) aus.protokoll(hm(uhr.jetzt()), "Regie", "GET /api/housekeepers", 200, "", `Hinweis: ${p.rolle} hat Level ${h.hkLevel}, Drehbuch ${soll} (Schritt 3 DM)`);
  }

  // ── Live-Kanal ──
  const liveDm = new LiveKanal("DM");
  const liveLucia = new LiveKanal("Lucia");
  const okDm = dm.cookie ? await liveDm.verbinde(zug.baseUrl, dm.cookie) : false;
  if (!okDm) aus.befund(hm(uhr.jetzt()), "hoch", "Live-Kanal (Socket.IO) für DM nicht verbunden", "WS /socket.io");
  if (hk("Lucia").s.cookie) await liveLucia.verbinde(zug.baseUrl, hk("Lucia").s.cookie!);

  const erwarteLive = async (meldung: string, namen: string[], seit: number, zimmer?: string) => {
    const ms = await liveDm.erwarte(namen, seit, 20_000, zimmer);
    mw.live.push({ meldung, ms });
    if (ms == null) aus.befund(hm(uhr.jetzt()), "mittel", `Kein Live-Ereignis beim DM nach „${meldung}“ (erwartet: ${namen.join(" | ")}) innerhalb 20 s`, "WS /socket.io", `live|${meldung}`);
    else aus.protokoll(hm(uhr.jetzt()), "DM (Live)", `WS ${namen.join("|")}`, "ok", zimmer ?? "", `${meldung}: ${ms} ms`);
  };

  // ── Uhr stellen ──
  const simTag = berlinTag(uhr.jetzt());
  if (args.von) await uhr.befehl({ cmd: "set", at: `${TAG}T${args.von}` });
  else if (!info.state || simTag !== TAG) await uhr.befehl({ cmd: "set", at: `${TAG}T07:00` });
  const planStatus = async () => (await dm.req("GET", "/api/import/status", { log: false })).json?.plan?.confirmed === true;
  let planBestaetigt = await planStatus();
  await uhr.befehl({ cmd: "faktor", faktor: planBestaetigt ? args.faktor : 1 });
  if (uhr.pausiert) await uhr.befehl({ cmd: "weiter" });

  // ── Befehle / Karten ──
  let wartetW: (() => void) | null = null;
  let pausiertDurchP = false;
  const hkStatus = () => hks.map((h) => "  " + h.status()).join("\n");
  const statusText = () => [
    `Sim-Zeit ${TAG_LABEL} ${hm(uhr.jetzt())} · ${uhr.pausiert ? "pausiert" : `×${uhr.faktor}`} · Plan ${planBestaetigt ? "bestätigt" : "offen"}`,
    hkStatus(),
    "Letzte Ereignisse:", ...letzte.slice(-8).map((s) => "  " + s),
    `Live (DM): ${liveDm.letzte(5).map((e) => `${e.name}${e.zimmer ? ` ${e.zimmer}` : ""}`).join(", ") || "–"}`,
  ].join("\n");
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", async (zeile) => {
    const t = zeile.trim();
    const z = hm(uhr.jetzt());
    if (!t) return;
    if (t === "w") {
      if (wartetW) { const f = wartetW; wartetW = null; aus.feedback(z, "w", "Karte erledigt"); f(); }
      else if (uhr.pausiert) { pausiertDurchP = false; await uhr.befehl({ cmd: "weiter" }); log("Uhr läuft."); }
      return;
    }
    if (t === "p") {
      if (wartetW) { log("Karte offen – erst mit w abschließen."); return; }
      if (uhr.pausiert) { pausiertDurchP = false; await uhr.befehl({ cmd: "weiter" }); log("Uhr läuft."); }
      else { pausiertDurchP = true; await uhr.befehl({ cmd: "pause" }); log("Uhr pausiert (p oder w = weiter)."); }
      aus.feedback(z, "p", uhr.pausiert ? "Pause" : "weiter");
      return;
    }
    if (t === "?") { log(statusText()); return; }
    const m = /^(F|I|R[123])\s+(.+)$/i.exec(t);
    if (m) { const art = m[1].toUpperCase(); aus.feedback(z, art === "F" ? "Fehler" : art === "I" ? "Idee" : `Reibung ${art.slice(1)}`, m[2]); log(`notiert (${art}).`); return; }
    log("Befehle: w · p · F <Text> · R1–R3 <Text> · I <Text> · ?");
  });

  const zeigeKarte = async (n: number, situation: string, aufgabe: string) => {
    const z = hm(uhr.jetzt());
    aus.protokoll(z, "Regie", `SIMON-KARTE ${n}`, "–", "", args.ohneKarten ? "nur protokolliert (--ohne-karten)" : "angezeigt");
    merke(`Karte ${n}`);
    if (args.ohneKarten) { aus.feedback(z, `Karte ${n}`, `(ohne Karten) ${situation}`); return; }
    await uhr.befehl({ cmd: "pause" });
    log(karte(n, hm(uhr.jetzt()), situation, aufgabe));
    await new Promise<void>((r) => { wartetW = r; });
    await uhr.befehl({ cmd: "weiter" });
  };

  // ── Messungen ──
  const creditSpanne = async (wann: string) => {
    const werte: { rolle: string; c: number; level: string }[] = [];
    for (const h of hks) if (!h.p.krank && h.s.cookie) { await h.liste(); if (h.listeStand) werte.push({ rolle: h.p.rolle, c: h.listeStand.creditsTotal, level: String(h.p.level) }); }
    const voll = werte.filter((w) => w.rolle !== "Tim");
    if (!voll.length) return;
    const max = Math.max(...voll.map((w) => w.c)), min = Math.min(...voll.map((w) => w.c));
    const avgL2 = voll.filter((w) => w.level !== "1").reduce((s, w) => s + w.c, 0) / Math.max(1, voll.filter((w) => w.level !== "1").length);
    const jana = voll.find((w) => w.rolle === "Jana");
    mw.credits = `${wann}: ${werte.map((w) => `${w.rolle} ${w.c}`).join(", ")} · Spanne Vollzeit ${(max - min).toFixed(2)} (${max - min <= 1.5 ? "≤ 1,5 ok" : "> 1,5"}) · Jana (L1) ${jana ? `${jana.c} vs. Ø L2/L3 ${avgL2.toFixed(2)}` : "–"}`;
    aus.protokoll(hm(uhr.jetzt()), "Regie", "Messwert 4", "–", "", mw.credits);
    if (max - min > 1.5) aus.befund(hm(uhr.jetzt()), "mittel", `Credit-Spanne Vollzeit ${(max - min).toFixed(2)} > 1,5`, "GET /api/lists/housekeeper", "credit-spanne");
    if (jana && jana.c >= avgL2) aus.befund(hm(uhr.jetzt()), "mittel", `Level-1-Regel: Jana (L1) hat ${jana.c} Credits, nicht weniger als Ø ${avgL2.toFixed(2)}`, "POST /api/autoplan/propose", "level1");
  };
  const zimmerVon = async (nummer: string) => {
    const r = await dm.req("GET", "/api/rooms", { log: false });
    return (r.json?.rooms ?? []).find((x: any) => String(x.number) === nummer) ?? null;
  };
  const offeneZimmer = async () => {
    const r = await dm.req("GET", "/api/rooms", { log: false });
    const offen = (r.json?.rooms ?? []).filter((x: any) => ["DIRTY", "IN_PROGRESS", "PICKUP"].includes(x.status));
    for (const h of hks) if (!h.p.krank && h.s.cookie) await h.liste();
    const jeHk = hks.filter((h) => !h.p.krank).map((h) => `${h.p.rolle} ${h.offeneZimmer.length}`).join(", ");
    return { anzahl: offen.length, nummern: offen.map((x: any) => String(x.number)).sort(), jeHk };
  };
  const erkannteListen = async () => {
    const r = await dm.req("GET", "/api/import/status", { log: false });
    const st = r.json?.status ?? {};
    const da = Object.entries(st).filter(([, v]: any) => v && v.businessDate).map(([k]) => k);
    mw.erkannt = `${da.length}/5 (${da.join(", ") || "–"})`;
  };

  const auto = args.ohneKarten;
  const fo = new FrontOffice(foSitz, abreisePlan(bel));
  const supAgent = new Supervisor(sup);
  const techAgent = new Techniker(tech);
  let mangelGemeldet = false;
  let vipLaeuft = false;

  const planeAuto = async () => {
    mw.planStartEcht = Date.now(); mw.planStartSim = hm(uhr.jetzt());
    const imp = await importiere(dm, path.resolve("docs/simulation/v3/tag1/opera"));
    aus.protokoll(hm(uhr.jetzt()), "DM", "– Import", "–", "", `erkannt ${imp.erkannt.join(",")} · übernommen ${imp.uebernommen.join(",")}`);
    const ids = HK_PROFILE.map((p) => finde(p.appName)?.id).filter((x): x is string => !!x);
    const r = await plane(dm, { hkIds: ids, supId: sup.userId, hmIds: hausmann ? [hausmann.id] : [] });
    aus.protokoll(hm(uhr.jetzt()), "DM", "– Plan", r.ok ? "ok" : "fehler", "", `zugeteilt ${r.zugeteilt}, offen ${r.offen}`);
  };

  const ereignisse: Ereignis[] = [
    { um: "07:00", name: "Karte 1 – Tagesplan", tu: async () => {
      if (auto) { await zeigeKarte(1, "5 PDFs bereit → Tagesplan erstellen (Runner plant als DM).", ""); await planeAuto(); return; }
      await zeigeKarte(1,
        "Es ist 07:00. Die 5 Opera-Listen liegen bereit (docs/simulation/v3/tag1/opera/: arrivals, departures, inhouse, forecast, traces). Team laut Dienstplan: Anna, Maria, Petra, Lucia, Sofia, Jana, Tim · Supervisor Lukas · Hausmann Hans. Stoppuhr startet mit w.",
        "Öffne /planung, lade die 5 PDFs hoch, wähle Team und Etagen, erstelle den Vorschlag und bestätige den Plan. Ziel: Listen raus bis 08:30. Die Uhr läuft danach 1:1; der Runner erkennt deine Bestätigung selbst.");
      mw.planStartEcht = Date.now(); mw.planStartSim = hm(uhr.jetzt());
    } },
    { um: "07:40", name: "Karte 2 – Maria krank", tu: async () => {
      await zeigeKarte(2, "Anruf: Maria (L2) ist krank und kommt heute nicht.", "Trage Maria als abwesend ein und verteile ihre Zimmer um (steht der Plan schon: Umverteilungsvorschlag prüfen und bestätigen).");
      if (auto) {
        const maria = hk("Maria").s.userId;
        if (maria) await dm.req("POST", `/api/housekeepers/${maria}/absent`, { body: { absent: true }, notiz: "Maria krank" });
        const n = await umverteilen(dm);
        aus.protokoll(hm(uhr.jetzt()), "DM", "– Umverteilung", "–", "", `${n} Vorschläge bestätigt`);
        if (n === 0 && maria) {
          // Planung L1 (Regel 11): bei Krankmeldung kein Vorschlag – der Supervisor verteilt von Hand (Board, Zimmer einzeln)
          const andere = hks.filter((h) => h.p.rolle !== "Maria" && h.p.rolle !== "Tim" && h.s.userId).map((h) => h.s.userId!);
          const m = await handUmverteilen(sup, maria, andere);
          aus.protokoll(hm(uhr.jetzt()), "Supervisor", "– Hand-Umverteilung", "–", "", `${m} Zimmer von Maria einzeln verteilt`);
          aus.befund(hm(uhr.jetzt()), "niedrig", `Krankmeldung: App macht absichtlich keinen Vorschlag (Regel 11) – ${m} Zimmer von Hand einzeln umverteilt (Aufwand Supervisor)`, "POST /api/rooms/:id/assign", "keine-umverteilung");
        }
      }
    } },
    { um: "08:30", name: "Prüfung Listen raus", tu: async () => {
      if (!planBestaetigt) aus.befund("08:30", "mittel", "Plan um 08:30 noch nicht bestätigt (Ziel Listen raus 08:30)", "GET /api/import/status", "listen-0830");
    } },
    { um: "09:00", name: "Karte 3 – Schichtbeginn", tu: async () => {
      await creditSpanne("09:00");
      await erkannteListen();
      await zeigeKarte(3, `Schichtbeginn, Teammeeting. Credits je HK: ${mw.credits || "–"}`, "Schau auf deine Übersicht. Wie gut ist der Überblick (1–5)? Was sagst du dem Team? Notiere mit I/R/F.");
    } },
    { um: "09:30", name: "Gast 214 DND", tu: async () => {
      const code = await gastCode(sup, dm, "214");
      if (!code) return;
      const seit = Date.now();
      const r = await gast.req("POST", `/api/guest/r/${code}/dnd`, { body: { window: "TWO_HOURS" }, zimmer: "214", notiz: "Gastseite: Bitte nicht stören (2 Std.)" });
      if (r.ok) await erwarteLive("DND 214", ["guestrequest:new", "notification:new"], seit);
    } },
    { um: "10:15", name: "Mangel Dusche tropft", tu: async () => {
      const wer = ["Anna", "Petra", "Sofia", "Lucia", "Jana", "Tim"].map(hk).find((h) => h.zustand === "arbeitet" && h.zimmer);
      if (!wer) { aus.protokoll(hm(uhr.jetzt()), "Regie", "– Mangel", "–", "", "keine HK im Zimmer – erneut in 5 Min"); throw new Error("später"); }
      const fd = new FormData();
      fd.set("category", "PLUMBING"); fd.set("note", "Dusche tropft");
      const seit = Date.now();
      const r = await wer.s.req("POST", `/api/rooms/${wer.zimmer!.id}/defects`, { form: fd, zimmer: wer.zimmer!.number, notiz: "Mangel: Dusche tropft" });
      if (r.ok) { mangelGemeldet = true; techAgent.beobachte(wer.zimmer!.number); await erwarteLive("Mangel Dusche", ["notification:new", "workorder:update"], seit); }
    } },
    { um: "10:45", name: "Karte 4 – VIP 430 früher", tu: async () => {
      await zeigeKarte(4, "FO ruft an: Der VIP-Gast der Suite 430 kommt um 11:30 statt 15:00. Das Zimmer ist noch nicht gereinigt.", "Sorge in der App dafür, dass 430 bis 11:30 gereinigt und abgenommen ist (Priorität, Zuteilung, Supervisor).");
      vipLaeuft = true;
      if (auto) {
        const id = await fo.arrivalId("430");
        if (id) await dm.req("PATCH", `/api/arrivals/${id}`, { body: { eta: isoAm("11:30"), earlyCheckIn: true, neededNow: true }, zimmer: "430", notiz: "VIP früher: ETA 11:30, sofort nötig" });
        else aus.befund(hm(uhr.jetzt()), "mittel", "Ankunft 430 nicht in /api/arrivals gefunden", "GET /api/arrivals");
      }
    } },
    { um: "11:00", name: "Late Check-out 317", tu: async () => {
      const seit = Date.now();
      await fo.lateCheckout("317", "14:00");
      await erwarteLive("Late Check-out 317", ["room:update", "dayplan:updated", "notification:new"], seit);
    } },
    { um: "11:30", name: "Karte 5 – VIP ist da", tu: async () => {
      const z = await zimmerVon("430");
      mw.vip430 = z ? `${z.status} um 11:30` : "nicht sichtbar";
      if (z && z.status !== "INSPECTED") aus.befund("11:30", "hoch", `VIP 430 um 11:30 nicht bezugsfertig (Status ${z.status})`, "GET /api/rooms", "vip430");
      await zeigeKarte(5, `Der VIP-Gast für 430 steht an der Rezeption. Runner misst: 430 = ${mw.vip430}.`, "Prüfe in der App: Ist 430 fertig und abgenommen? Hast du es rechtzeitig gesehen? (Notiere mit R/F/I.)");
    } },
    { um: "11:45", name: "DND 214 abgelaufen?", tu: async () => {
      const z = await zimmerVon("214");
      if (z?.guestDndActive) aus.befund("11:45", "mittel", "DND „2 Stunden“ (214, 09:30) ist um 11:45 noch aktiv – läuft nicht ab", "GET /api/rooms", "dnd-ablauf");
    } },
    { um: "12:30", name: "Supervisor lehnt Abnahme ab", tu: async () => { merke("Supervisor darf ablehnen"); } },
    { um: "13:00", name: "Gast 115 Reinigung ab 13 Uhr", tu: async () => {
      const code = await gastCode(sup, dm, "115");
      if (!code) return;
      const seit = Date.now();
      const r = await gast.req("POST", `/api/guest/r/${code}/clean-request`, { body: { timing: "LATER", time: "13:00" }, zimmer: "115", notiz: "Gastseite: Reinigung ab 13:00" });
      if (r.ok) await erwarteLive("Reinigungswunsch 115", ["guestrequest:new", "notification:new"], seit);
    } },
    { um: "16:30", name: "Karte 6 – Restzimmer", tu: async () => {
      const o = await offeneZimmer();
      await zeigeKarte(6, `16:30 – offen: ${o.anzahl} Zimmer (je HK: ${o.jeHk}). Schichtende 17:30.`, "Restzimmer vs. Restzeit: Was tust du? (Überstunden, umverteilen, auf morgen) – setze es in der App um.");
    } },
    { um: "17:30", name: "Karte 7 – Tagesabschluss", tu: async () => {
      const o = await offeneZimmer();
      mw.offen1730 = `${o.anzahl} (${o.nummern.join(", ") || "–"}) · je HK: ${o.jeHk}`;
      await zeigeKarte(7, `Tagesabschluss. Offen: ${o.anzahl} Zimmer.`, "Gib Noten 1–5 (Planung, Überblick, Meldungen, Tempo, Vertrauen in Vorschlag) als I-Befehle ein, dazu deine Top-3-Reibungen (R1–R3). Zustand für Tag 2 bleibt auf dem Server stehen.");
    } },
  ];

  // Wiedereinstieg / --von: frühere Ereignisse überspringen
  const start = tagesMinute(uhr.jetzt());
  for (const e of ereignisse) if (minuten(e.um) < start) { e.erledigt = true; aus.protokoll(hm(uhr.jetzt()), "Regie", `– ${e.name}`, "–", "", "übersprungen (Start nach diesem Zeitpunkt)"); }
  if (auto && !planBestaetigt && start > minuten("07:00")) await planeAuto();

  // ── Abschluss ──
  let beendet = false;
  const abschluss = async (grund: "normal" | "abbruch" | "fehler", fehler?: string) => {
    if (beendet) return;
    beendet = true;
    try { await uhr.befehl({ cmd: "pause" }); } catch { /* Uhr nicht erreichbar */ }
    const z = hm(uhr.jetzt());
    if (!mw.offen1730) { try { const o = await offeneZimmer(); mw.offen1730 = `${o.anzahl} (Stand ${z}, Lauf ${grund})`; } catch { /* egal */ } }
    if (!mw.erkannt) { try { await erkannteListen(); } catch { /* egal */ } }
    const luc = hk("Lucia");
    mw.lucia = luc.angestossen ? `angestoßen ${luc.angestossen}` : luc.pauseBeendet ? `nicht angestoßen – selbst zurück (spätestens ${"13:45"})` : luc.pauseGemeldetOhneZimmer ? "Pause ohne Zimmer – in der App nicht sichtbar" : "–";
    const b = aus.zaehlung();
    const dauer = mw.planStartEcht && mw.planBestaetigtEcht ? Math.round((mw.planBestaetigtEcht - mw.planStartEcht) / 60000) : null;
    const md = [
      `# Messwerte Tag 1 (Runner, Lauf ${grund}, Stand Sim ${z})`, "",
      "Nr | Messwert | Wert",
      "---|---|---",
      `1 | Planungsdauer Upload→Bestätigung (heute ca. 1:30 h Papier) | ${dauer != null ? `${dauer} Min echt (Sim ${mw.planStartSim}→${mw.planBestaetigtSim})` : "nicht gemessen"}`,
      `2 | Listen raus um (Ziel 08:30) | ${mw.listenRaus || "nicht bestätigt"}`,
      `3 | Reaktionszeit je Meldung, verpasste Meldungen | Zustellung Live beim DM: ${mw.live.map((l) => `${l.meldung} ${l.ms == null ? "FEHLT" : `${l.ms} ms`}`).join("; ") || "–"} · Reaktion/verpasst: von Simon`,
      `4 | Credit-Spanne Vollzeit (±1,5), Level-1-Regel | ${mw.credits || "nicht gemessen"}`,
      `5 | VIP rechtzeitig | 430 ${mw.vip430 || "nicht gemessen"}${fo.eingecheckt.get("430") ? ` · Check-in ${fo.eingecheckt.get("430")}` : ""}`,
      `6 | offene Zimmer 17:30 | ${mw.offen1730 || "–"}`,
      `7 | Pausen korrekt / vergessenes Pausenende erkannt | Lucia: ${mw.lucia}`,
      `8 | alle 5 Listen erkannt | ${mw.erkannt || "–"}`,
      `9 | Befunde je Schwere (Runner-Kandidaten) | kritisch ${b.kritisch} · hoch ${b.hoch} · mittel ${b.mittel} · niedrig ${b.niedrig}`,
      "", "Noten, Reibungen, Reaktion auf Meldungen: von Simon (simon-feedback.md).",
      ...(fehler ? ["", `Abbruch-Grund: ${fehler}`] : []),
    ].join("\n");
    aus.schreibe("messwerte.md", md + "\n");
    const zustand = {
      ende: grund, simZeit: `${TAG} ${z}`, echt: new Date().toISOString(), planBestaetigt,
      ereignisse: ereignisse.map((e) => ({ um: e.um, name: e.name, erledigt: !!e.erledigt })),
      hk: hks.map((h) => ({ rolle: h.p.rolle, zustand: h.p.krank ? "krank" : h.zustand, zimmer: h.zimmer?.number ?? null, erledigt: h.erledigt, offen: h.offeneZimmer })),
      fo: { checkoutsOffen: fo.plan.filter((a) => !a.erledigt).map((a) => a.nummer), eingecheckt: Object.fromEntries(fo.eingecheckt) },
      technik: techAgent.erledigt, supervisor: { abnahmen: supAgent.abnahmen, abgelehnt: supAgent.abgelehnt }, befunde: b,
    };
    writeFileSync(path.join(outDir, "zustand-ende.json"), JSON.stringify(zustand, null, 2));
    liveDm.schliesse(); liveLucia.schliesse(); rl.close();
    log(`\nEnde (${grund}). Uhr pausiert. Ausgabe: ${path.relative(process.cwd(), outDir)}`);
  };
  process.on("SIGINT", () => { void abschluss("abbruch").finally(() => process.exit(130)); });
  process.on("SIGTERM", () => { void abschluss("abbruch").finally(() => process.exit(143)); });

  // ── Hauptschleife ──
  const bis = minuten(args.bis);
  let letzteUhr = 0, letzterPlanCheck = 0;
  log(`Start: Sim ${hm(uhr.jetzt())} · ${auto ? "ohne Karten (Auto-DM)" : "mit Karten"} · Faktor nach Plan ${args.faktor} · bis ${args.bis}`);
  try {
    while (!beendet) {
      if (Date.now() - letzteUhr > 3000) { await uhr.hole(); letzteUhr = Date.now(); }
      const sim = uhr.jetzt();
      const t = tagesMinute(sim);
      if (berlinTag(sim) !== TAG || t >= bis) break;

      if (!planBestaetigt && Date.now() - letzterPlanCheck > 10_000) {
        letzterPlanCheck = Date.now();
        if (await planStatus()) {
          planBestaetigt = true;
          mw.planBestaetigtEcht = Date.now(); mw.planBestaetigtSim = hm(sim); mw.listenRaus = hm(sim);
          aus.protokoll(hm(sim), "Regie", "GET /api/import/status", 200, "", "Plan bestätigt → Listen live");
          merke("Plan bestätigt");
          await uhr.befehl({ cmd: "faktor", faktor: args.faktor });
          if (!auto) log(`Plan bestätigt um ${hm(sim)} – Uhr jetzt ×${args.faktor}.`);
        }
      }

      for (const e of ereignisse) {
        if (e.erledigt || minuten(e.um) > t) continue;
        try { await e.tu(); e.erledigt = true; merke(e.name); }
        catch (err) {
          // „später“: in 5 Sim-Minuten erneut (max. 30 Min nach Soll)
          const neu = Math.min(t + 5, minuten(e.um) + 30);
          if (neu <= t || (err as Error).message !== "später") { e.erledigt = true; aus.protokoll(hm(sim), "Regie", `– ${e.name}`, "–", "", `nicht ausgeführt: ${(err as Error).message}`); }
          else e.um = `${String(Math.floor(neu / 60)).padStart(2, "0")}:${String(neu % 60).padStart(2, "0")}`;
        }
        break; // ein Ereignis je Takt (Uhr kann durch Karte pausiert worden sein)
      }
      if (uhr.pausiert) { await schlaf(1000); continue; }

      const s2 = uhr.jetzt();
      await Promise.all(hks.map((h) => h.takt(s2)));
      if (t >= minuten("07:30")) await fo.takt(s2);
      if (vipLaeuft && !fo.eingecheckt.has("430") && t >= minuten("11:30")) await fo.checkins(s2, ["430"]);
      if (t >= minuten("14:00")) await fo.checkins(s2);
      if (t >= minuten("09:15")) await supAgent.takt(s2, Date.parse(isoAm("12:30")));
      if (mangelGemeldet) await techAgent.takt(s2);

      // Lucia: Anstoß über Live-Kanal (Meldung/Nachricht an sie) erkennen
      const luc = hk("Lucia");
      if (luc.zustand === "pause-vergessen" && !luc.angestossen) {
        const an = liveLucia.ereignisse.find((e) => e.echt >= luc.vergessenSeitEcht && e.name === "notification:new" && e.zielUser === luc.s.userId);
        if (an) luc.angestossen = `${hm(s2)} (Meldung/Nachricht erhalten)`;
      }
      void pausiertDurchP;
      await schlaf(1000);
    }
    await abschluss("normal");
  } catch (err) {
    log(`Fehler: ${(err as Error).message}`);
    await abschluss("fehler", (err as Error).message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && /runner\.ts$/.test(process.argv[1])) {
  main().catch((e) => { console.error(`Abbruch: ${(e as Error).message}`); process.exit(1); });
}
