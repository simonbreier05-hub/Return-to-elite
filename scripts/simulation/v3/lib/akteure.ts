/**
 * Weitere Rollen-Agenten: Front Office (Check-outs, Late Check-out, Check-ins), Supervisor (Abnahmen, eine Ablehnung),
 * Techniker (Arbeitsaufträge), Gast (über den Zimmer-Code wie die Gastseite).
 */
import type { Sitzung } from "./http";
import { hm, hash, isoAm, minuten, tagesMinute, zufall } from "./basis";
import type { Belegung } from "./zeiten";

// ── Front Office ─────────────────────────────────────────────────────────────
export interface Abreise { nummer: string; um: number /* Tagesminute */; erledigt: boolean; versuche: number }

/** Check-outs 07:30–12:00, Spitze 10–12 (60 %); 430 um 10:30 (VIP-Turn), 317 erst 14:00 (Late Check-out). */
export function abreisePlan(b: Belegung): Abreise[] {
  const r = zufall(hash(`${b.seed}|checkout`));
  const nummern = [...b.zimmer.values()].filter((z) => z.status === "Abreise").map((z) => z.nummer).sort();
  return nummern.map((n) => {
    let um: number;
    if (n === "430") um = minuten("10:30");
    else if (n === "317") um = minuten("14:00");
    else um = r() < 0.6 ? minuten("10:00") + Math.floor(r() * 120) : minuten("07:30") + Math.floor(r() * 150);
    return { nummer: n, um, erledigt: false, versuche: 0 };
  }).sort((a, b) => a.um - b.um);
}

export class FrontOffice {
  private ids = new Map<string, string>(); // Zimmernummer → roomId (aus der FO-Abreiseliste)
  eingecheckt = new Map<string, string>(); // Nummer → Sim-HH:MM
  private naechsteCheckin = 0;
  constructor(readonly s: Sitzung, readonly plan: Abreise[]) {}

  async ladeAbreisen(): Promise<boolean> {
    const r = await this.s.req("GET", "/api/front-office/departures", { log: false });
    for (const d of r.json?.departures ?? []) this.ids.set(String(d.number), d.roomId);
    return this.ids.size > 0;
  }
  async roomId(nummer: string): Promise<string | null> {
    if (!this.ids.has(nummer)) await this.ladeAbreisen();
    return this.ids.get(nummer) ?? null;
  }

  async takt(sim: number) {
    const t = tagesMinute(sim);
    for (const a of this.plan) {
      if (a.erledigt || a.um > t) continue;
      const id = await this.roomId(a.nummer);
      if (!id) {
        a.versuche++;
        if (a.versuche === 1) this.s.ctx.aus.protokoll(this.s.ctx.zeit(), this.s.rolle, "GET /api/front-office/departures", "–", a.nummer, "Abreise noch nicht in der FO-Liste (Tagesplan fehlt?) – später");
        a.um = t + 10;
        if (a.versuche > 20) { a.erledigt = true; this.s.ctx.aus.befund(this.s.ctx.zeit(), "mittel", `Abreise ${a.nummer} erscheint nie in der FO-Abreiseliste`, "GET /api/front-office/departures"); }
        continue;
      }
      const r = await this.s.req("POST", `/api/rooms/${id}/checkout`, { body: {}, zimmer: a.nummer, notiz: "Check-out" });
      a.erledigt = r.ok || r.status === 409;
      if (!a.erledigt) a.um = t + 5;
    }
  }

  async lateCheckout(nummer: string, zeit: string) {
    const id = await this.roomId(nummer);
    if (!id) { this.s.ctx.aus.befund(this.s.ctx.zeit(), "mittel", `Late Check-out ${nummer}: Zimmer nicht in FO-Abreiseliste`, "GET /api/front-office/departures"); return; }
    await this.s.req("PATCH", `/api/rooms/${id}/late-checkout`, { body: { time: zeit }, zimmer: nummer, notiz: `Late Check-out ${zeit} von Hand` });
  }

  /** Ankünfte: einchecken, sobald Zimmer INSPECTED und Vorgast raus (ab `ab`, nur bestimmte Nummern wenn `nur`). */
  async checkins(sim: number, nur?: string[]): Promise<void> {
    if (sim < this.naechsteCheckin && !nur) return;
    if (!nur) this.naechsteCheckin = sim + 10 * 60_000;
    const r = await this.s.req("GET", "/api/arrivals", { log: false });
    for (const a of r.json?.arrivals ?? []) {
      const n = String(a.room?.number ?? "");
      if (a.status !== "EXPECTED" || !n || (nur && !nur.includes(n))) continue;
      if (a.room?.status !== "INSPECTED") continue;
      const c = await this.s.req("PATCH", `/api/arrivals/${a.id}`, { body: { status: "CHECKED_IN" }, zimmer: n, notiz: "Check-in", erwartet: ["CHECKIN_ROOM_NOT_READY", "CHECKIN_GUEST_PRESENT"] });
      if (c.ok) this.eingecheckt.set(n, hm(sim));
    }
  }

  async arrivalId(nummer: string): Promise<string | null> {
    const r = await this.s.req("GET", "/api/arrivals", { log: false });
    const a = (r.json?.arrivals ?? []).find((x: any) => String(x.room?.number) === nummer);
    return a?.id ?? null;
  }
}

// ── Supervisor ───────────────────────────────────────────────────────────────
export class Supervisor {
  private gesehenClean = new Map<string, number>(); // roomId → Sim-ms
  private naechste = 0;
  abgelehnt: string | null = null;
  abnahmen = 0;
  leer = 0;
  constructor(readonly s: Sitzung) {}

  async takt(sim: number, ablehnenAb: number) {
    if (sim < this.naechste) return;
    this.naechste = sim + 5 * 60_000;
    const r = await this.s.req("GET", "/api/rooms", { log: false });
    const rooms: any[] = r.json?.rooms ?? [];
    if (r.ok && rooms.length === 0) {
      if (++this.leer === 3) this.s.ctx.aus.befund(this.s.ctx.zeit(), "mittel", "Supervisor sieht keine Zimmer (Etagen nicht zugeteilt oder Tagesplan fehlt)", "GET /api/rooms");
      return;
    }
    for (const z of rooms) {
      if (z.status !== "CLEAN") { this.gesehenClean.delete(z.id); continue; }
      if (!this.gesehenClean.has(z.id)) { this.gesehenClean.set(z.id, sim); continue; }
      if (sim - this.gesehenClean.get(z.id)! < 10 * 60_000) continue; // ~10 Sim-Min bis zur Abnahme
      if (!this.abgelehnt && sim >= ablehnenAb) {
        const a = await this.s.req("POST", `/api/rooms/${z.id}/status`, { body: { status: "PICKUP", note: "Bad: Kalkflecken an der Armatur, Spiegel streifig" }, zimmer: String(z.number), notiz: "Abnahme abgelehnt (Nacharbeit)" });
        if (a.ok) { this.abgelehnt = String(z.number); this.gesehenClean.delete(z.id); continue; }
      }
      const a = await this.s.req("POST", `/api/rooms/${z.id}/status`, { body: { status: "INSPECTED" }, zimmer: String(z.number), notiz: "Abnahme", erwartet: ["GUEST_STILL_IN_ROOM"] });
      if (a.ok) this.abnahmen++;
      this.gesehenClean.delete(z.id);
    }
  }
}

// ── Techniker ────────────────────────────────────────────────────────────────
export class Techniker {
  private auftraege = new Map<string, { nummer: string; schritt: number; ab: number }>();
  private naechste = 0;
  erledigt: { nummer: string; um: string }[] = [];
  constructor(readonly s: Sitzung) {}

  /** Nur Aufträge zu den vom Runner gemeldeten Zimmern bearbeiten. */
  beobachte(nummer: string) { this.auftraege.set(`zimmer:${nummer}`, { nummer, schritt: 0, ab: 0 }); }

  async takt(sim: number) {
    if (sim < this.naechste || this.auftraege.size === 0) return;
    this.naechste = sim + 3 * 60_000;
    const r = await this.s.req("GET", "/api/workorders", { log: false });
    for (const w of r.json?.workOrders ?? []) {
      const n = String(w.defect?.room?.number ?? w.room?.number ?? "");
      const k = `zimmer:${n}`;
      if (!this.auftraege.has(k) || w.status === "RESOLVED" || w.status === "CLOSED") continue;
      const a = this.auftraege.get(k)!;
      if (sim < a.ab) continue;
      const weiter: [string, number, string | undefined][] = [["ACK", 5, undefined], ["IN_PROGRESS", 25, undefined], ["RESOLVED", 0, "Dichtung am Duschkopf getauscht, dicht."]];
      const ziel = w.status === "OPEN" ? 0 : w.status === "ACK" ? 1 : w.status === "IN_PROGRESS" ? 2 : -1;
      if (ziel < 0) continue;
      const [status, dauer, note] = weiter[ziel];
      const p = await this.s.req("PATCH", `/api/workorders/${w.id}`, { body: { status, ...(note ? { note } : {}) }, zimmer: n, notiz: `Auftrag → ${status}` });
      if (p.ok) {
        a.ab = sim + dauer * 60_000;
        if (status === "RESOLVED") { this.erledigt.push({ nummer: n, um: hm(sim) }); this.auftraege.delete(k); }
      }
    }
  }
}

// ── Gast (Zimmer-Code) ───────────────────────────────────────────────────────
export async function gastCode(sup: Sitzung, dm: Sitzung, nummer: string): Promise<string | null> {
  for (const s of [sup, dm]) {
    const r = await s.req("GET", "/api/rooms/guest-access", { notiz: `Zimmer-Code für ${nummer} holen` });
    const z = (r.json?.rooms ?? []).find((x: any) => String(x.number) === nummer);
    if (z?.code) {
      if (s === dm) sup.ctx.aus.befund(sup.ctx.zeit(), "niedrig", `Zimmer-Code ${nummer} nur über DM erreichbar (Supervisor-Etage nicht zugeteilt?)`, "GET /api/rooms/guest-access");
      return String(z.code);
    }
  }
  sup.ctx.aus.befund(sup.ctx.zeit(), "mittel", `Kein Zimmer-Code für ${nummer} gefunden – Gastaktion nicht möglich`, "GET /api/rooms/guest-access");
  return null;
}

export { isoAm };
