/**
 * Housekeeper-Agent: holt das nächste Zimmer LIVE aus GET /api/lists/housekeeper (gleiche Reihenfolge wie der HK-Bildschirm),
 * startet (POST /api/rooms/:id/status IN_PROGRESS), wartet die Zimmerzeit in Sim-Minuten, meldet fertig (CLEAN).
 * DND / Gast noch im Zimmer / „Reinigung ab“ → überspringen, später erneut. Pausen über POST /api/work/pause (BREAK).
 */
import type { Sitzung } from "./http";
import { hm, minuten, tagesMinute } from "./basis";
import { zimmerMinuten, type Belegung, type Level } from "./zeiten";

export interface HkProfil {
  rolle: string; // Drehbuch-Name (Anna …)
  appName: string; // Seed-Nutzer
  level: Level;
  start: string; ende: string;
  pause: [string, string] | null;
  vergisstPausenende?: boolean;
  krank?: boolean;
}

export const HK_PROFILE: HkProfil[] = [
  { rolle: "Anna", appName: "Aylin Kaya", level: 3, start: "09:00", ende: "17:30", pause: ["12:00", "12:30"] },
  { rolle: "Maria", appName: "Maria Silva", level: 2, start: "09:00", ende: "17:30", pause: null, krank: true },
  { rolle: "Petra", appName: "Petra Novak", level: 3, start: "09:00", ende: "17:30", pause: ["12:30", "13:00"] },
  { rolle: "Lucia", appName: "Lucia Ferrari", level: 2, start: "09:00", ende: "17:30", pause: ["12:30", "13:00"], vergisstPausenende: true },
  { rolle: "Sofia", appName: "Sena Demir", level: 2, start: "09:00", ende: "17:30", pause: ["12:00", "12:30"] },
  { rolle: "Jana", appName: "Elena Popescu", level: 1, start: "09:00", ende: "17:30", pause: ["13:00", "13:30"] },
  { rolle: "Tim", appName: "Joanna Kowalska", level: "trainee", start: "09:00", ende: "13:00", pause: null },
];

/** Teammeeting 09:00–09:10 (Annahme), danach erste Zimmer. */
export const ARBEITSBEGINN = "09:10";
/** Lucia meldet sich spätestens um 13:45 selbst zurück, wenn niemand sie anstößt. */
export const LUCIA_SPAETESTENS = "13:45";

export interface Zeile {
  id: string; number: string; floor: number; status: string; kind: string; laundry?: boolean; vip?: boolean; dnd?: boolean;
  credits?: number; cleanAfter?: string | null; checkedOut?: boolean; pause?: unknown; rush?: boolean; serviceNow?: boolean;
}

type Zustand = "frei" | "arbeitet" | "pause" | "pause-vergessen" | "feierabend";

export class HkAgent {
  zustand: Zustand = "frei";
  zimmer: Zeile | null = null;
  /** Sim-ms, wann das aktuelle Zimmer fertig ist */
  fertigUm = 0;
  /** bei Pause eingefrorene Restzeit */
  restMs = 0;
  etageVorher: number | null = null;
  naechsteAbfrage = 0;
  zurueckstellen = new Map<string, number>(); // roomId → Sim-ms
  erledigt: string[] = [];
  listeStand: { total: number; done: number; creditsTotal: number; creditsDone: number } | null = null;
  offeneZimmer: string[] = [];
  pauseGemeldetOhneZimmer = false;
  angestossen: string | null = null;
  /** Echtzeit, ab der Lucia ihr Pausenende „vergessen“ hat (für Anstoß-Erkennung über den Live-Kanal) */
  vergessenSeitEcht = 0;
  pauseBeendet = false;
  private busy = false;

  constructor(readonly p: HkProfil, readonly s: Sitzung, private bel: Belegung, private aus = s.ctx.aus) {}

  private z() { return this.s.ctx.zeit(); }

  async liste(log = false): Promise<Zeile[] | null> {
    const r = await this.s.req("GET", "/api/lists/housekeeper", { log });
    if (!r.ok) return null;
    const p = r.json?.progress;
    if (p) this.listeStand = { total: p.total, done: p.done, creditsTotal: p.creditsTotal, creditsDone: p.creditsDone };
    const rows: Zeile[] = (r.json?.rooms ?? []).map((x: any) => ({
      id: x.id, number: String(x.number), floor: x.floor, status: x.status, kind: x.kind, laundry: x.laundry, vip: x.vip, dnd: x.dnd,
      credits: x.credits, cleanAfter: x.cleanAfter, checkedOut: x.checkedOut, pause: x.pause, rush: x.rush, serviceNow: x.serviceNow,
    })); // guest wird bewusst nicht übernommen
    this.offeneZimmer = rows.filter((x) => ["DIRTY", "IN_PROGRESS", "PICKUP"].includes(x.status)).map((x) => x.number);
    return rows;
  }

  /** Ein Schritt; `sim` = aktuelle Sim-Zeit (ms). */
  async takt(sim: number) {
    if (this.busy || this.p.krank) return;
    this.busy = true;
    try { await this.schritt(sim); } finally { this.busy = false; }
  }

  private async schritt(sim: number) {
    const t = tagesMinute(sim);
    if (this.zustand === "feierabend") return;
    if (t < minuten(ARBEITSBEGINN)) return;

    // Pausen
    if (this.p.pause) {
      const [a, b] = this.p.pause.map(minuten);
      if (t >= a && t < b && (this.zustand === "frei" || this.zustand === "arbeitet") && !this.pauseBeendet) return this.pauseBeginnen(sim);
      if (t >= b && this.zustand === "pause") {
        if (this.p.vergisstPausenende) { this.zustand = "pause-vergessen"; this.vergessenSeitEcht = Date.now(); this.aus.protokoll(this.z(), this.p.rolle, "– (keine Aktion)", "–", this.zimmer?.number ?? "", "Pausenende NICHT gemeldet (Drehbuch: vergisst Pausenende)"); }
        else return this.pauseEnden(sim, "Pausenende");
      }
      if (this.zustand === "pause-vergessen") return this.pruefeAnstoss(sim, t);
      if (this.zustand === "pause") return;
    }

    // Schichtende: laufendes Zimmer fertig machen, kein neues beginnen
    const ende = minuten(this.p.ende);
    if (this.zustand === "arbeitet" && sim >= this.fertigUm) return this.fertig(sim);
    if (this.zustand === "arbeitet") return;
    if (t >= ende) {
      this.zustand = "feierabend";
      await this.liste(true);
      this.aus.protokoll(this.z(), this.p.rolle, "– Schichtende", "–", "", `offen in Liste: ${this.offeneZimmer.length}${this.offeneZimmer.length ? ` (${this.offeneZimmer.join(", ")})` : ""}`);
      return;
    }
    if (sim < this.naechsteAbfrage) return;
    await this.naechstes(sim, t, ende);
  }

  private async naechstes(sim: number, t: number, ende: number) {
    const rows = await this.liste();
    if (!rows) { this.naechsteAbfrage = sim + 5 * 60_000; return; }
    // laufendes Zimmer (z. B. nach Neustart des Runners) weiterführen
    const laufend = rows.find((x) => x.status === "IN_PROGRESS" && !x.pause);
    if (laufend) return this.beginne(sim, laufend, true);
    for (const x of rows) {
      if (!["DIRTY", "PICKUP"].includes(x.status)) continue;
      const zurueck = this.zurueckstellen.get(x.id);
      if (zurueck && sim < zurueck) continue;
      if (x.dnd) { this.stelleZurueck(x, sim, 20, "DND laut Liste – übersprungen"); continue; }
      if (x.cleanAfter && Date.parse(x.cleanAfter) > sim) { this.stelleZurueck(x, Date.parse(x.cleanAfter), 0, `Reinigung erst ab ${hm(Date.parse(x.cleanAfter))} – übersprungen`); continue; }
      if ((x.kind === "DEPARTURE" || x.kind === "SAME_DAY_TURN") && x.checkedOut === false) { this.stelleZurueck(x, sim, 15, "Abreise noch nicht ausgecheckt – später"); continue; }
      // passt das Zimmer noch in die Schicht? (+10 Min Kulanz)
      const est = zimmerMinuten(this.bel, { nummer: x.number, art: x.kind, level: this.p.level, hk: this.p.rolle, etageVorher: this.etageVorher, etage: x.floor, laundry: x.laundry, vip: x.vip, credits: x.credits, nacharbeit: x.status === "PICKUP" });
      if (t + est.min > ende + 10) { this.naechsteAbfrage = sim + 10 * 60_000; return; }
      const ok = await this.beginne(sim, x, false);
      if (ok) return;
    }
    this.naechsteAbfrage = sim + 5 * 60_000; // nichts machbar → in 5 Sim-Minuten erneut
  }

  private stelleZurueck(x: Zeile, abMs: number, plusMin: number, notiz: string) {
    const bis = abMs + plusMin * 60_000;
    if (!this.zurueckstellen.has(x.id) || (this.zurueckstellen.get(x.id) ?? 0) < bis) {
      this.zurueckstellen.set(x.id, bis);
      this.aus.protokoll(this.z(), this.p.rolle, "– (Liste)", "–", x.number, notiz);
    }
  }

  private async beginne(sim: number, x: Zeile, schonLaufend: boolean): Promise<boolean> {
    if (!schonLaufend) {
      const r = await this.s.req("POST", `/api/rooms/${x.id}/status`, { body: { status: "IN_PROGRESS" }, zimmer: x.number, notiz: x.status === "PICKUP" ? "Nacharbeit beginnen" : "Zimmer beginnen", erwartet: ["GUEST_DND_ACTIVE", "GUEST_STILL_IN_ROOM", "INVALID_TRANSITION"] });
      if (!r.ok) {
        if (r.code === "GUEST_DND_ACTIVE" || r.code === "GUEST_STILL_IN_ROOM") { this.zurueckstellen.set(x.id, sim + 20 * 60_000); return false; }
        this.zurueckstellen.set(x.id, sim + 30 * 60_000);
        return false;
      }
    }
    const est = zimmerMinuten(this.bel, { nummer: x.number, art: x.kind, level: this.p.level, hk: this.p.rolle, etageVorher: this.etageVorher, etage: x.floor, laundry: x.laundry, vip: x.vip, credits: x.credits, nacharbeit: x.status === "PICKUP" });
    this.zimmer = x;
    this.zustand = "arbeitet";
    this.fertigUm = sim + est.min * 60_000;
    this.aus.protokoll(this.z(), this.p.rolle, "– Zimmerzeit", "–", x.number, `${est.min} Min (${est.teile}) → fertig ca. ${hm(this.fertigUm)}`);
    return true;
  }

  private async fertig(sim: number) {
    const x = this.zimmer!;
    const r = await this.s.req("POST", `/api/rooms/${x.id}/status`, { body: { status: "CLEAN", ...(x.laundry ? { laundryChanged: true } : {}) }, zimmer: x.number, notiz: "fertig" });
    if (!r.ok && r.status !== 0) {
      // Status hat sich inzwischen geändert (z. B. Supervisor) – Zimmer loslassen
      this.aus.protokoll(this.z(), this.p.rolle, "– (fertig fehlgeschlagen)", r.status, x.number, "Zimmer losgelassen");
    } else if (!r.ok) return; // Netz: beim nächsten Takt erneut
    this.erledigt.push(x.number);
    this.etageVorher = x.floor;
    this.zimmer = null;
    this.zustand = "frei";
    this.naechsteAbfrage = 0;
    void sim;
  }

  private async pauseBeginnen(sim: number) {
    if (this.zustand === "arbeitet" && this.zimmer) {
      const r = await this.s.req("POST", "/api/work/pause", { body: { targetType: "ROOM", targetId: this.zimmer.id, action: "pause", reason: "BREAK" }, zimmer: this.zimmer.number, notiz: "Pause beginnen (über Zimmer-Pause, Grund BREAK)" });
      this.restMs = Math.max(0, this.fertigUm - sim);
      if (!r.ok) this.aus.befund(this.z(), "mittel", `${this.p.rolle}: Pause über Zimmer-Pause nicht möglich`, "POST /api/work/pause");
    } else {
      this.restMs = 0;
      this.aus.protokoll(this.z(), this.p.rolle, "– (kein Weg)", "–", "", "Pause beginnen – kein Zimmer offen, App hat keine persönliche Pause");
      this.aus.befund(this.z(), "mittel", "Persönliche Pause (ohne begonnenes Zimmer) lässt sich in der App nicht melden; nur Zimmer-Pause (BREAK) vorhanden", "– (kein Weg; vgl. stats.ts breakStartedAt)", "keine-pause-funktion");
      this.pauseGemeldetOhneZimmer = true;
    }
    this.zustand = "pause";
  }

  private async pauseEnden(sim: number, notiz: string) {
    this.pauseBeendet = true;
    if (this.zimmer) {
      const r = await this.s.req("POST", "/api/work/pause", { body: { targetType: "ROOM", targetId: this.zimmer.id, action: "resume" }, zimmer: this.zimmer.number, notiz, erwartet: ["NOT_PAUSED"] });
      void r;
      this.zustand = "arbeitet";
      this.fertigUm = sim + this.restMs;
    } else {
      this.aus.protokoll(this.z(), this.p.rolle, "– (kein Weg)", "–", "", `${notiz} – ohne Zimmer, nichts zu melden`);
      this.zustand = "frei";
      this.naechsteAbfrage = 0;
    }
  }

  /** Lucia: erkannt, wenn jemand ihre Zimmer-Pause aufhebt oder ihr eine Meldung schickt; sonst 13:45 selbst. */
  private async pruefeAnstoss(sim: number, t: number) {
    if (this.zimmer) {
      const rows = await this.liste();
      const row = rows?.find((x) => x.id === this.zimmer!.id);
      if (row && !row.pause && row.status === "IN_PROGRESS") {
        this.angestossen = `${hm(sim)} (Pause von anderer Stelle aufgehoben)`;
        this.aus.protokoll(this.z(), this.p.rolle, "– angestoßen", "–", row.number, "Zimmer-Pause wurde von anderer Stelle aufgehoben → arbeitet weiter");
        this.pauseBeendet = true;
        this.zustand = "arbeitet";
        this.fertigUm = sim + this.restMs;
        return;
      }
    }
    if (this.angestossen) return this.pauseEnden(sim, "Pausenende nach Anstoß");
    if (t >= minuten(LUCIA_SPAETESTENS)) {
      this.aus.protokoll(this.z(), this.p.rolle, "– (selbst)", "–", this.zimmer?.number ?? "", `niemand hat angestoßen – meldet sich um ${LUCIA_SPAETESTENS} selbst zurück`);
      return this.pauseEnden(sim, "Pausenende (selbst, verspätet)");
    }
  }

  status(): string {
    const z = this.zimmer ? ` Zimmer ${this.zimmer.number} bis ${hm(this.fertigUm)}` : "";
    const l = this.listeStand ? ` · Liste ${this.listeStand.done}/${this.listeStand.total}, offen ${this.offeneZimmer.length}` : "";
    return `${this.p.rolle.padEnd(6)} ${this.p.krank ? "krank" : this.zustand}${z}${l}`;
  }
}
