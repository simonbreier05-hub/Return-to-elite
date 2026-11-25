/**
 * Auto-Planung als Duty Manager (nur mit --ohne-karten): dieselben Wege wie /planung im Browser.
 *   Import: PDFs lokal mit loadList/parseList lesen (wie useImportSession im Browser) → POST /api/import/batches → …/apply
 *   Team:   GET/PUT /api/planung/team · Etagen: PUT /api/planung/floors · Tagesplan: POST /api/dayplan/merge
 *   Plan:   POST /api/autoplan/propose → POST /api/autoplan/confirm
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadList, parseList } from "@/lib/import/readFile";
import { crossCheckArrivals } from "@/lib/import/parsers";
import type { ArrivalRow, DepartureRow, ParseResult } from "@/lib/import/types";
import type { ImportType } from "@/lib/domain";
import type { Sitzung } from "./http";
import { TAG } from "./basis";

export const PDFS = ["inhouse.pdf", "departures.pdf", "arrivals.pdf", "forecast.pdf", "traces.pdf"];

export interface PlanErgebnis { ok: boolean; erkannt: string[]; uebernommen: string[]; zugeteilt: number; offen: number; hinweis: string }

export async function importiere(dm: Sitzung, ordner: string): Promise<{ erkannt: string[]; uebernommen: string[] }> {
  const settings = await dm.req("GET", "/api/settings", { log: false });
  const roomInventory: number | undefined = settings.json?.settings?.roomInventory;
  const layout = (await dm.req("GET", "/api/import/layout", { log: false })).json?.layout ?? {};
  const gelesen: { name: string; type: ImportType; hash: string; r: ParseResult<any> }[] = [];
  const erkannt: string[] = [];
  for (const name of PDFS) {
    const bytes = new Uint8Array(readFileSync(path.join(ordner, name)));
    const list = await loadList(name, bytes);
    if (!list.type) { dm.ctx.aus.befund(dm.ctx.zeit(), "hoch", `Liste ${name} nicht erkannt (kein Typ)`, "lokal loadList"); continue; }
    erkannt.push(list.type);
    const r = parseList(list.type, list, { today: TAG, roomInventory, layoutDateFormat: layout[list.type] }) as ParseResult<any>;
    gelesen.push({ name, type: list.type, hash: createHash("sha256").update(bytes).digest("hex"), r });
  }
  const pick = (t: ImportType) => gelesen.find((g) => g.type === t)?.r;
  const kreuz = pick("ARRIVALS") && pick("DEPARTURES")
    ? crossCheckArrivals(pick("ARRIVALS") as ParseResult<ArrivalRow>, pick("DEPARTURES") as ParseResult<DepartureRow>) : [];
  const uebernommen: string[] = [];
  for (const g of gelesen) {
    const eigene = [...g.r.issues, ...(g.type === "ARRIVALS" ? kreuz : [])];
    if (eigene.some((i) => i.severity === "CRITICAL")) {
      dm.ctx.aus.befund(dm.ctx.zeit(), "hoch", `Liste ${g.type}: kritischer Lesebefund, Übernahme gesperrt (${eigene.filter((i) => i.severity === "CRITICAL").map((i) => i.code).join(",")})`, "lokal parseList");
      continue;
    }
    const sub = await dm.req("POST", "/api/import/batches", {
      body: { type: g.type, fileHash: g.hash, reportDate: g.r.reportDate, periodFrom: g.r.periodFrom, periodTo: g.r.periodTo, issues: eigene, rows: g.r.rows },
      notiz: `Import ${g.type} (${g.r.rows.length} Zeilen)`,
    });
    if (!sub.ok) continue;
    if (sub.json.critical) {
      dm.ctx.aus.befund(dm.ctx.zeit(), "hoch", `Server meldet kritisch für ${g.type} – Liste verworfen`, "POST /api/import/batches");
      await dm.req("POST", `/api/import/batches/${sub.json.batchId}/reject`, { body: {}, notiz: g.type });
      continue;
    }
    const ap = await dm.req("POST", `/api/import/batches/${sub.json.batchId}/apply`, { body: {}, notiz: `übernehmen ${g.type}` });
    if (ap.ok) uebernommen.push(g.type);
    const fmt = g.r.dates?.format;
    if (ap.ok && fmt && layout[g.type] !== fmt) await dm.req("PUT", "/api/import/layout", { body: { type: g.type, dateFormat: fmt }, notiz: g.type });
  }
  return { erkannt, uebernommen };
}

/** Team (ohne abwesende), Etagen an den Supervisor, Tagesplan, Vorschlag, Bestätigen. */
export async function plane(dm: Sitzung, o: { hkIds: string[]; supId: string | null; hmIds: string[] }): Promise<{ ok: boolean; zugeteilt: number; offen: number }> {
  const team = await dm.req("GET", `/api/planung/team?date=${TAG}`, { notiz: "Team laden" });
  if (!team.ok) return { ok: false, zugeteilt: 0, offen: 0 };
  await dm.req("PUT", "/api/planung/team", { body: { date: TAG, hk: o.hkIds, sup: o.supId ? [o.supId] : [], hm: o.hmIds }, notiz: `Team: ${o.hkIds.length} HK` });
  if (o.supId) await dm.req("PUT", "/api/planung/floors", { body: { date: TAG, floors: { 1: o.supId, 2: o.supId, 3: o.supId, 4: o.supId, 5: o.supId } }, notiz: "Etagen 1–5 → Supervisor" });
  await dm.req("POST", "/api/dayplan/merge", { body: { date: TAG }, notiz: "Tagesplan erstellen" });
  const vor = await dm.req("POST", "/api/autoplan/propose", { body: { date: TAG, attendantIds: o.hkIds }, notiz: "Vorschlag" });
  if (!vor.ok) return { ok: false, zugeteilt: 0, offen: 0 };
  const assignment: Record<string, string | null> = vor.json?.result?.assignment ?? {};
  let best = await dm.req("POST", "/api/autoplan/confirm", { body: { proposalId: vor.json.proposalId, assignment }, notiz: "Plan bestätigen", erwartet: ["OPEN_ROOMS", "STARTED_ROOMS"] });
  if (!best.ok && (best.code === "OPEN_ROOMS" || best.code === "STARTED_ROOMS")) {
    dm.ctx.aus.befund(dm.ctx.zeit(), "niedrig", `Bestätigen verlangt Rückfrage (${best.code}) – Runner bestätigt mit acceptOpen/confirmStarted`, "POST /api/autoplan/confirm");
    best = await dm.req("POST", "/api/autoplan/confirm", { body: { proposalId: vor.json.proposalId, assignment, acceptOpen: true, confirmStarted: true }, notiz: "Plan bestätigen (offene akzeptiert)" });
  }
  const zugeteilt = Object.values(assignment).filter(Boolean).length;
  const offen = Object.values(assignment).filter((v) => !v).length;
  return { ok: best.ok, zugeteilt, offen };
}

/** Nach Krankmeldung: offene Umverteilungsvorschläge bestätigen (wie die Karte auf dem Supervisor-Bildschirm). */
export async function umverteilen(dm: Sitzung): Promise<number> {
  const r = await dm.req("GET", `/api/redistribution?date=${TAG}`, { notiz: "Umverteilung laden" });
  const vs: { id: string }[] = r.json?.suggestions ?? [];
  let n = 0;
  for (const v of vs) if ((await dm.req("POST", `/api/redistribution/${v.id}`, { body: { action: "confirm" }, notiz: "Umverteilung bestätigen" })).ok) n++;
  return n;
}

/**
 * Hand-Umverteilung wie auf dem Supervisor-Board (Zimmer einzeln einer HK zuteilen: POST /api/rooms/:id/assign).
 * Die App macht bei Krankmeldung absichtlich keinen Vorschlag (Planung L1, Regel 11) – der Supervisor verteilt von Hand.
 * Verteilt die noch nicht begonnenen Zimmer von `vonId` reihum an die HK mit den wenigsten offenen Credits.
 */
export async function handUmverteilen(s: Sitzung, vonId: string, anIds: string[]): Promise<number> {
  const r = await s.req("GET", "/api/rooms", { log: false });
  const rooms: any[] = r.json?.rooms ?? [];
  const fertig = (st: string) => st === "INSPECTED" || st === "CLEAN";
  const last = new Map(anIds.map((id) => [id, 0]));
  for (const z of rooms) if (z.assignedToId && last.has(z.assignedToId) && !fertig(z.status)) last.set(z.assignedToId, last.get(z.assignedToId)! + (Number(z.credit) || 1));
  const offen = rooms.filter((z) => z.assignedToId === vonId && !fertig(z.status) && z.status !== "IN_PROGRESS");
  let n = 0;
  for (const z of offen) {
    const ziel = [...last.entries()].sort((a, b) => a[1] - b[1])[0]?.[0];
    if (!ziel) break;
    let a = await s.req("POST", `/api/rooms/${z.id}/assign`, { body: { attendantId: ziel }, zimmer: String(z.number), notiz: "Hand-Umverteilung (krank)", erwartet: ["ASSIGN_WARNINGS"] });
    if (!a.ok && a.code === "ASSIGN_WARNINGS") a = await s.req("POST", `/api/rooms/${z.id}/assign`, { body: { attendantId: ziel, confirmWarnings: true }, zimmer: String(z.number), notiz: "Hand-Umverteilung trotz Hinweis" });
    if (a.ok) { n++; last.set(ziel, last.get(ziel)! + (Number(z.credit) || 1)); }
  }
  return n;
}
