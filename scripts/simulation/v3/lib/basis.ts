/**
 * Grundlagen des Simulations-Runners v3: Zugänge (.env.simulation), Zeit-Helfer, Zufall mit Seed, Ausgabedateien.
 * Keine Gastnamen, keine Geheimnisse in Ausgaben.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

export const TAG = "2026-12-07";
export const TAG_LABEL = "Mo 07.12.";

// ── Zugänge ──────────────────────────────────────────────────────────────────
export interface Zugang { baseUrl: string; token: string | null; datei: string | null }

/** Sucht .env.simulation: SIM_ENV_FILE → ./.env.simulation → Hauptordner des Repos (git common dir). */
export function findeEnvDatei(): string | null {
  if (process.env.SIM_ENV_FILE) return existsSync(process.env.SIM_ENV_FILE) ? process.env.SIM_ENV_FILE : null;
  const lokal = path.resolve(".env.simulation");
  if (existsSync(lokal)) return lokal;
  try {
    const common = execSync("git rev-parse --path-format=absolute --git-common-dir", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const haupt = path.join(path.dirname(common), ".env.simulation");
    if (existsSync(haupt)) return haupt;
  } catch { /* kein git */ }
  return null;
}

export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const roh of text.split(/\r?\n/)) {
    const z = roh.trim();
    if (!z || z.startsWith("#")) continue;
    const i = z.indexOf("=");
    if (i < 1) continue;
    let v = z.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[z.slice(0, i).trim()] = v;
  }
  return out;
}

/** Umgebung schlägt Datei. Token wird nie ausgegeben. */
export function ladeZugang(): Zugang {
  const datei = findeEnvDatei();
  const aus = datei ? parseEnv(readFileSync(datei, "utf8")) : {};
  const baseUrl = (process.env.SIM_BASE_URL || aus.SIM_BASE_URL || "").replace(/\/+$/, "");
  const token = process.env.SIM_CONTROL_TOKEN || aus.SIM_CONTROL_TOKEN || null;
  return { baseUrl, token, datei };
}

// ── Zeit ─────────────────────────────────────────────────────────────────────
const fmtHm = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hour12: false });
const fmtTag = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
/** "HH:MM" in Berlin. */
export const hm = (ms: number) => fmtHm.format(new Date(ms));
/** "YYYY-MM-DD" in Berlin. */
export const berlinTag = (ms: number) => fmtTag.format(new Date(ms));
/** "HH:MM" → Minuten seit Mitternacht. */
export const minuten = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
/** Minuten seit Mitternacht (Berlin) einer Sim-Zeit. */
export const tagesMinute = (ms: number) => minuten(hm(ms));
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(Math.round(min % 60)).padStart(2, "0")}`;
/** Berlin-Uhrzeit am Simulationstag → ISO (UTC). Dezember = MEZ (+01:00). */
export const isoAm = (hhmmStr: string, tag = TAG) => new Date(`${tag}T${hhmmStr}:00+01:00`).toISOString();
export const schlaf = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ── Zufall mit Seed (mulberry32 + String-Hash) ───────────────────────────────
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Deterministischer Wert in [0,1) je Schlüssel. */
export const wuerfel = (schluessel: string) => zufall(hash(schluessel))();

// ── Ausgabe ──────────────────────────────────────────────────────────────────
export type Schwere = "kritisch" | "hoch" | "mittel" | "niedrig";

/** Entfernt alles, was wie ein Gastname/Freitext aus Serverantworten aussehen könnte: nur Codes und eigene Texte. */
export const sauber = (s: string) => s.replace(/\|/g, "/").replace(/\s+/g, " ").trim().slice(0, 200);

export class Ausgabe {
  readonly dir: string;
  private befundZahl: Record<Schwere, number> = { kritisch: 0, hoch: 0, mittel: 0, niedrig: 0 };
  private befundSchluessel = new Set<string>();
  readonly befunde: { zeit: string; schwere: Schwere; text: string; route: string }[] = [];

  constructor(dir: string, private echo: (s: string) => void = () => {}) {
    this.dir = dir;
    mkdirSync(dir, { recursive: true });
    this.kopf("protokoll.md", "# Protokoll Tag 1 (Runner)\n\nSim-Zeit | Rolle | Methode Route | HTTP-Status | Zimmer | Notiz\n---|---|---|---|---|---\n");
    this.kopf("befunde-roh.md", "# Befunde roh (Kandidaten, vom Runner)\n\nSim-Zeit | Schwere-Vorschlag | Beobachtung | Route\n---|---|---|---\n");
    this.kopf("simon-feedback.md", "# Simon-Feedback Tag 1\n\nSim-Zeit | Art | Text\n---|---|---\n");
  }
  private kopf(name: string, text: string) {
    const p = path.join(this.dir, name);
    if (!existsSync(p)) writeFileSync(p, text);
    else appendFileSync(p, `\n<!-- neuer Lauf ${new Date().toISOString()} -->\n`);
  }
  protokoll(zeit: string, rolle: string, methodeRoute: string, status: number | string, zimmer: string, notiz: string) {
    appendFileSync(path.join(this.dir, "protokoll.md"), `${zeit} | ${rolle} | ${sauber(methodeRoute)} | ${status} | ${zimmer || "–"} | ${sauber(notiz) || "–"}\n`);
  }
  /** Befund-Kandidat; gleicher `schluessel` wird nur einmal geschrieben. */
  befund(zeit: string, schwere: Schwere, text: string, route: string, schluessel?: string) {
    const k = schluessel ?? `${text}|${route}`;
    if (this.befundSchluessel.has(k)) return;
    this.befundSchluessel.add(k);
    this.befundZahl[schwere]++;
    this.befunde.push({ zeit, schwere, text: sauber(text), route: sauber(route) });
    appendFileSync(path.join(this.dir, "befunde-roh.md"), `${zeit} | ${schwere} | ${sauber(text)} | ${sauber(route) || "–"}\n`);
    this.echo(`  ! Befund-Kandidat (${schwere}): ${sauber(text)}`);
  }
  feedback(zeit: string, art: string, text: string) {
    appendFileSync(path.join(this.dir, "simon-feedback.md"), `${zeit} | ${art} | ${sauber(text)}\n`);
  }
  zaehlung() { return { ...this.befundZahl }; }
  schreibe(name: string, text: string) { writeFileSync(path.join(this.dir, name), text); }
}
