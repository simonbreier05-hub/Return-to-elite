/**
 * HTTP-Schicht: eine Sitzung je Rolle (Cookie `stayclean_session` aus dem Schnell-Login), Wiederholung mit Backoff,
 * jede Aktion ins Protokoll. Fehlertexte der App werden NIE übernommen (können Gastnamen enthalten) — nur `code`.
 */
import type { Ausgabe, Schwere } from "./basis";
import { schlaf } from "./basis";

export interface Antwort<T = any> { status: number; ok: boolean; json: T; code: string | null }

export interface Kontext {
  base: string;
  aus: Ausgabe;
  /** aktuelle Sim-Zeit "HH:MM" für Protokollzeilen */
  zeit: () => string;
  /** für Tests austauschbar */
  fetch?: typeof fetch;
}

export interface Optionen {
  body?: unknown;
  form?: FormData;
  /** Zimmernummer fürs Protokoll */
  zimmer?: string;
  notiz?: string;
  /** false = nicht protokollieren (z. B. häufige Abfragen), Fehler werden trotzdem protokolliert */
  log?: boolean;
  /** Status/Codes, die fachlich erwartet sind (kein Befund), z. B. 409 GUEST_DND_ACTIVE */
  erwartet?: (string | number)[];
  /** Schwere, falls doch ein Befund entsteht */
  schwere?: Schwere;
  /** Fehlerstatus nicht als Befund melden (Aufrufer entscheidet) */
  keinBefund?: boolean;
}

export class Sitzung {
  cookie: string | null = null;
  userId: string | null = null;
  constructor(readonly ctx: Kontext, readonly rolle: string) {}

  async login(email: string): Promise<boolean> {
    const r = await this.req("POST", "/api/auth/dev-login", { body: { email }, notiz: "Schnell-Login" });
    return r.ok && !!this.cookie;
  }

  async req<T = any>(methode: string, route: string, o: Optionen = {}): Promise<Antwort<T>> {
    const f = this.ctx.fetch ?? fetch;
    const headers: Record<string, string> = {};
    if (this.cookie) headers.cookie = this.cookie;
    let body: BodyInit | undefined;
    if (o.form) body = o.form;
    else if (o.body !== undefined) { headers["content-type"] = "application/json"; body = JSON.stringify(o.body); }

    let letzter: Antwort<T> = { status: 0, ok: false, json: {} as T, code: "NETZWERK" };
    for (let versuch = 0; versuch < 4; versuch++) {
      if (versuch > 0) await schlaf(Math.min(8000, 750 * 2 ** (versuch - 1)));
      try {
        const res = await f(this.ctx.base + route, { method: methode, headers, body, redirect: "manual" });
        const setCookie = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [res.headers.get("set-cookie") ?? ""];
        for (const c of setCookie) {
          const m = /stayclean_session=([^;]*)/.exec(c);
          if (m) this.cookie = `stayclean_session=${m[1]}`;
        }
        const text = await res.text();
        let json: any = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
        letzter = { status: res.status, ok: res.ok, json, code: typeof json?.code === "string" ? json.code : null };
        // Gateway-Fehler/429 wiederholen; 500 nur bei GET (ein schreibender Aufruf könnte schon gewirkt haben); 4xx sind fachlich
        if ([429, 502, 503, 504].includes(res.status) || (res.status >= 500 && methode === "GET")) continue;
        break;
      } catch {
        letzter = { status: 0, ok: false, json: {} as T, code: "NETZWERK" };
      }
    }
    this.protokolliere(methode, route, letzter, o);
    return letzter;
  }

  private protokolliere(methode: string, rohRoute: string, a: Antwort, o: Optionen) {
    // Zimmer-Code der Gastseite ist ein Zugangsschlüssel → nie ins Protokoll
    const route = rohRoute.replace(/\/api\/guest\/r\/[^/?]+/, "/api/guest/r/:code");
    const erwartet = !a.ok && (o.erwartet ?? []).some((e) => e === a.status || e === a.code);
    if (o.log !== false || !a.ok) {
      const notiz = [o.notiz, a.code ? `code=${a.code}` : "", erwartet ? "(erwartet)" : ""].filter(Boolean).join(" ");
      this.ctx.aus.protokoll(this.ctx.zeit(), this.rolle, `${methode} ${route}`, a.status || "–", o.zimmer ?? "", notiz);
    }
    if (a.ok || erwartet || o.keinBefund) return;
    const schwere: Schwere = o.schwere ?? (a.status >= 500 || a.status === 0 ? "hoch" : a.status === 403 || a.status === 404 ? "mittel" : "niedrig");
    const was = a.status === 0 ? "Server nicht erreichbar (nach 4 Versuchen)"
      : a.status === 403 ? "Rolle darf diesen Weg nicht (403) – fehlender Weg in der Oberfläche?"
      : a.status === 404 ? "Weg/Objekt nicht gefunden (404)"
      : `Fehlerstatus ${a.status}`;
    this.ctx.aus.befund(this.ctx.zeit(), schwere, `${this.rolle}: ${was}${a.code ? ` code=${a.code}` : ""}${o.zimmer ? ` Zimmer ${o.zimmer}` : ""}${o.notiz ? ` (${o.notiz})` : ""}`,
      `${methode} ${route}`, `${this.rolle}|${methode}|${route.replace(/[a-z0-9]{20,}/gi, ":id")}|${a.status}|${a.code}`);
  }
}
