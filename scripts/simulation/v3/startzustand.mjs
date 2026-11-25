#!/usr/bin/env node
/**
 * Sim v3 – Startzustand nach dem Seed über die App-Routen wiederherstellen (nie direkt in die DB).
 *  1. DM-Login (Schnell-Login /api/auth/dev-login)
 *  2. Einstellungen aus docs/simulation/v3/preview-snapshot-2026-11-25/settings.json → PATCH /api/settings (nur abweichende, erlaubte Werte)
 *  3. Besetzung laut Drehbuch-Anhang → PATCH /api/housekeepers/:id (Level/Arbeitsmodell/aktiv; Präferenz-Etagen, Tagesziel, Einschränkungen aus dem Schnappschuss)
 * Aufruf: node scripts/simulation/v3/startzustand.mjs [--nur-pruefen]
 * Liest SIM_BASE_URL aus .env.simulation (Hauptordner). Gibt keine Secrets aus.
 */
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

const nurPruefen = process.argv.includes("--nur-pruefen");
function envDatei() {
  if (process.env.SIM_ENV_FILE) return process.env.SIM_ENV_FILE;
  if (existsSync(".env.simulation")) return ".env.simulation";
  const common = execSync("git rev-parse --path-format=absolute --git-common-dir").toString().trim();
  return path.join(path.dirname(common), ".env.simulation");
}
const env = Object.fromEntries(readFileSync(envDatei(), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const B = (env.SIM_BASE_URL || "").replace(/\/$/, "");
if (!B) throw new Error("SIM_BASE_URL fehlt in .env.simulation");

const SNAP = "docs/simulation/v3/preview-snapshot-2026-11-25";
const snapSettings = JSON.parse(readFileSync(`${SNAP}/settings.json`, "utf8"));
const snapHkRaw = JSON.parse(readFileSync(`${SNAP}/housekeepers.json`, "utf8"));
const snapHk = snapHkRaw.housekeepers ?? snapHkRaw;

/** Drehbuch-Anhang (Simon OK 25.11.2026). */
const BESETZUNG = {
  "Aylin Kaya": { rolle: "Anna" },
  "Maria Silva": { rolle: "Maria", hkLevel: 2 },
  "Petra Novak": { rolle: "Petra", hkLevel: 3, hkType: "VOLLZEIT" },
  "Lucia Ferrari": { rolle: "Lucia", hkType: "VOLLZEIT" },
  "Sena Demir": { rolle: "Sofia", hkType: "VOLLZEIT" },
  "Elena Popescu": { rolle: "Jana", hkLevel: 1 },
  "Joanna Kowalska": { rolle: "Tim" },
  "Fatima Benali": { rolle: "–", hkActive: false },
  "Grace Okafor": { rolle: "–", hkActive: false },
  "Ingrid Hausmann": { rolle: "–", hkActive: false },
};
const ERLAUBT = ["blockedRecheckMinutes", "welfareCheckMinutes", "etaWarningMinutes", "releaseQueueBacklogThreshold", "roomsPerAttendantMin", "roomsPerAttendantMax", "attendantPoolMax", "roomInventory", "guestPurgeHour", "guestStayDeleteDays", "autoplanMaxFloors", "stayoverFactor", "stayoverLaundryFactor", "linenCycleDays", "autoplanManyTraces", "minutesPerCredit", "earlyFinishMinutes", "redistributionMaxMoves", "statusRewindMinutes", "chatRetentionDays", "roomsVzMin", "roomsVzMax", "roomsTzMin", "roomsTzMax", "roomsAzMin", "roomsAzMax", "creditTolerance", "maxSuitesPerHk", "suiteMinCredit", "redistributeOnAbsence", "lateCheckoutAfterMinutes", "dndReminderHour", "floorSuggestWindow", "floorSuggestMinDays", "floorDemandingWarnShare", "learnWindow", "learnMinDays", "learnExpireDays", "learnStaffDropShare", "workdataMinSamples", "workdataRetentionDays", "shiftMinutes", "workStartHour"];

let cookie = "";
async function api(method, p, body) {
  const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get("set-cookie");
  if (sc) cookie = sc.split(";")[0];
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json };
}

const users = (await api("GET", "/api/auth/dev-login")).json?.users ?? [];
const dm = users.find((u) => u.role === "duty_manager");
if (!dm) throw new Error("Schnell-Login nicht verfügbar oder kein DM");
console.log("DM-Login", (await api("POST", "/api/auth/dev-login", { email: dm.email })).status);

// --- Einstellungen ---
const jetzt = (await api("GET", "/api/settings")).json;
const patch = {};
for (const k of ERLAUBT) {
  const soll = snapSettings.settings?.[k];
  if (soll !== undefined && soll !== jetzt.settings?.[k]) patch[k] = soll;
}
const diffMap = (soll, ist) => Object.fromEntries(Object.entries(soll ?? {}).filter(([k, v]) => ist?.[k] !== v));
const w = diffMap(snapSettings.weights, jetzt.weights); if (Object.keys(w).length) patch.weights = w;
const aw = diffMap(snapSettings.autoplanWeights, jetzt.autoplanWeights); if (Object.keys(aw).length) patch.autoplanWeights = aw;
const rtm = diffMap(snapSettings.roomTypeMap, jetzt.roomTypeMap); if (Object.keys(rtm).length) patch.roomTypeMap = rtm;
if (snapSettings.hotelDefaultLanguage && snapSettings.hotelDefaultLanguage !== jetzt.hotelDefaultLanguage) patch.hotelDefaultLanguage = snapSettings.hotelDefaultLanguage;
console.log("Einstellungen abweichend:", Object.keys(patch).join(", ") || "keine");
if (!nurPruefen && Object.keys(patch).length) console.log("PATCH /api/settings", (await api("PATCH", "/api/settings", patch)).status);

// --- Besetzung ---
const hkJetztRaw = (await api("GET", "/api/housekeepers")).json;
const hkJetzt = hkJetztRaw.housekeepers ?? hkJetztRaw;
for (const h of hkJetzt) {
  const b = BESETZUNG[h.name];
  if (!b) { console.log("ohne Besetzung:", h.name); continue; }
  const alt = snapHk.find((s) => s.name === h.name) ?? {};
  // DB/Schnappschuss speichern Listen als "1,2" – die Route erwartet Arrays.
  const liste = (v) => (Array.isArray(v) ? v : String(v ?? "").split(",").map((x) => x.trim()).filter(Boolean));
  const body = {
    hkType: b.hkType ?? alt.hkType ?? h.hkType,
    hkLevel: b.hkLevel ?? alt.hkLevel ?? h.hkLevel,
    homeFloors: liste(alt.homeFloors ?? h.homeFloors).map(Number),
    dailyTarget: alt.dailyTarget ?? h.dailyTarget ?? null,
    hkActive: b.hkActive ?? true,
    hkRestrictions: liste(alt.hkRestrictions ?? h.hkRestrictions),
  };
  const st = nurPruefen ? "-" : (await api("PATCH", `/api/housekeepers/${h.id}`, body)).status;
  console.log(`${h.name.padEnd(16)} → ${b.rolle.padEnd(6)} L${body.hkLevel} ${body.hkType} aktiv=${body.hkActive} PATCH ${st}`);
}

// --- Kontrolle ---
const s2 = (await api("GET", "/api/settings")).json.settings;
console.log("Kontrolle: minutesPerCredit", s2.minutesPerCredit, "stayoverFactor", s2.stayoverFactor);
const rooms = (await api("GET", "/api/rooms")).json;
const arr = rooms?.rooms ?? rooms;
if (Array.isArray(arr)) console.log("Zimmer sichtbar:", arr.length);
