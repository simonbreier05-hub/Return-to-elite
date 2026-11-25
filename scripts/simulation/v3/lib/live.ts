/**
 * Live-Kanal (Socket.IO) wie die echte Oberfläche: Cookie der Rolle als extraHeaders, Pfad /socket.io.
 * Zeichnet Ereignisse mit Echtzeit auf; `erwarte` prüft, ob nach einer Aktion ein Ereignis ankommt (sonst Befund-Kandidat).
 * Nutzdaten werden nicht gespeichert (können Gastdaten enthalten) — nur Name, Zeit und Zimmernummer, falls vorhanden.
 */
import { io, type Socket } from "socket.io-client";

export interface LiveEreignis { name: string; echt: number; zimmer: string | null; zielUser: string | null; typ: string | null }

const zimmerAus = (p: any): string | null => {
  const n = p?.room?.number ?? p?.notification?.room?.number ?? p?.workOrder?.defect?.room?.number ?? p?.guestRequest?.room?.number ?? p?.number ?? null;
  return n == null ? null : String(n);
};

export class LiveKanal {
  ereignisse: LiveEreignis[] = [];
  verbunden = false;
  private s: Socket | null = null;
  private warter: { pruef: (e: LiveEreignis) => boolean; fertig: (e: LiveEreignis | null) => void }[] = [];

  constructor(readonly rolle: string) {}

  verbinde(base: string, cookie: string): Promise<boolean> {
    return new Promise((resolve) => {
      const s = io(base, { path: "/socket.io", transports: ["websocket"], extraHeaders: { cookie }, reconnection: true, reconnectionDelay: 2000 });
      this.s = s;
      const t = setTimeout(() => resolve(false), 15000);
      s.on("connect", () => { this.verbunden = true; clearTimeout(t); resolve(true); });
      s.on("disconnect", () => { this.verbunden = false; });
      s.on("connect_error", () => { /* Wiederverbindung läuft */ });
      s.onAny((name: string, p: any) => {
        const e: LiveEreignis = {
          name, echt: Date.now(), zimmer: zimmerAus(p),
          zielUser: p?.notification?.targetUserId ?? p?.targetUserId ?? null,
          typ: p?.notification?.type ?? p?.guestRequest?.kind ?? null,
        };
        this.ereignisse.push(e);
        if (this.ereignisse.length > 5000) this.ereignisse.splice(0, 1000);
        for (const w of [...this.warter]) if (w.pruef(e)) { this.warter.splice(this.warter.indexOf(w), 1); w.fertig(e); }
      });
    });
  }

  /** Wartet (Echtzeit) auf ein passendes Ereignis ab `seit`. Liefert Latenz in ms oder null. */
  erwarte(namen: string[], seit: number, timeoutMs: number, zimmer?: string): Promise<number | null> {
    const pruef = (e: LiveEreignis) => namen.includes(e.name) && e.echt >= seit && (!zimmer || !e.zimmer || e.zimmer === zimmer);
    const schon = this.ereignisse.find(pruef);
    if (schon) return Promise.resolve(schon.echt - seit);
    return new Promise((resolve) => {
      const w = { pruef, fertig: (e: LiveEreignis | null) => resolve(e ? e.echt - seit : null) };
      this.warter.push(w);
      setTimeout(() => { const i = this.warter.indexOf(w); if (i >= 0) { this.warter.splice(i, 1); resolve(null); } }, timeoutMs);
    });
  }

  letzte(n: number) { return this.ereignisse.slice(-n); }
  schliesse() { this.s?.close(); this.s = null; }
}
