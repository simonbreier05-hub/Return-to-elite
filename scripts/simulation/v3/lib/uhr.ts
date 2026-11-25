/**
 * Sim-Uhr (S0): einzige Zeitquelle ist GET /api/sim/clock. Zwischen zwei Abfragen wird mit dem Faktor hochgerechnet.
 * Steuerung nur über POST /api/sim/clock mit Header x-sim-token (Token wird nie ausgegeben).
 */
import type { Kontext } from "./http";
import { schlaf } from "./basis";

export interface UhrZustand { simAnker: number; echtAnker: number; faktor: number; pausiert: boolean }
export interface UhrInfo { active: boolean; state: UhrZustand | null; serverEcht: number; simNow: number }

export class SimUhr {
  info: UhrInfo | null = null;
  private geholtEcht = 0;
  constructor(private ctx: Kontext, private token: string | null) {}

  private get f() { return this.ctx.fetch ?? fetch; }

  async hole(): Promise<UhrInfo> {
    for (let v = 0; v < 5; v++) {
      try {
        const r = await this.f(this.ctx.base + "/api/sim/clock", { headers: { "cache-control": "no-store" } });
        if (r.ok) {
          this.info = (await r.json()) as UhrInfo;
          this.geholtEcht = Date.now();
          return this.info;
        }
      } catch { /* erneut */ }
      await schlaf(1000 * 2 ** v);
    }
    throw new Error("Sim-Uhr nicht erreichbar (GET /api/sim/clock)");
  }

  /** Aktuelle Sim-Zeit (ms), aus letzter Abfrage hochgerechnet. */
  jetzt(): number {
    const i = this.info;
    if (!i) return Date.now();
    if (!i.state || i.state.pausiert) return i.simNow;
    return i.simNow + (Date.now() - this.geholtEcht) * i.state.faktor;
  }
  get pausiert() { return !!this.info?.state?.pausiert; }
  get faktor() { return this.info?.state?.faktor ?? 1; }

  /** POST /api/sim/clock. Gibt HTTP-Status zurück; Zustand wird danach neu geholt. */
  async befehl(body: Record<string, unknown>): Promise<number> {
    if (!this.token) throw new Error("SIM_CONTROL_TOKEN fehlt (.env.simulation)");
    let status = 0;
    for (let v = 0; v < 4; v++) {
      try {
        const r = await this.f(this.ctx.base + "/api/sim/clock", {
          method: "POST", headers: { "content-type": "application/json", "x-sim-token": this.token }, body: JSON.stringify(body),
        });
        status = r.status;
        await r.text().catch(() => "");
        if (r.ok || (r.status >= 400 && r.status < 500)) break;
      } catch { status = 0; }
      await schlaf(1000 * 2 ** v);
    }
    this.ctx.aus.protokoll(this.ctx.zeit(), "Regie", `POST /api/sim/clock ${String(body.cmd)}${body.faktor ? ` ${body.faktor}` : ""}${body.at ? ` ${body.at}` : ""}`, status || "–", "", "");
    if (status === 200) await this.hole().catch(() => null);
    return status;
  }
}
