/**
 * Simulation v3 — erzeugt das Belegungsmodell Mo 07.12. – Mi 09.12.2026 (docs/simulation/v3/belegung.json) und die
 * fünf Opera-PDFs für Tag 1 (docs/simulation/v3/tag1/opera/) und prüft sie sofort mit dem echten Import-Leser der App
 * (wie v2 scripts/simulation/opera/generate.ts; keine App-Änderung, nur Lesen). Nur ERFUNDENE Gäste.
 *
 *   npx tsx scripts/simulation/v3/opera/generate.ts          schreibt JSON, PDFs, README
 *   npx tsx scripts/simulation/v3/opera/generate.ts --check  prüft nur (schreibt nichts)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deriveDayPlan } from "@/lib/dayplan/derive";
import { lateCheckoutFrom } from "@/lib/dayplan/lateCheckout";
import { checkPlausibility } from "@/lib/import/plausibility";
import { loadList, parseList } from "@/lib/import/readFile";
import type { ArrivalRow, DepartureRow, ForecastDayRow, InHouseRow, TraceRow } from "@/lib/import/types";
import { ROOM_LIST } from "@/lib/rooms/roomList";
import { dmy } from "../../opera/haus";
import {
  ALLERGY_ROOMS, DAYS, DREHBUCH, GROUP, INVENTORY, LINEN_CYCLE, SEED, WEEKDAY_DE, addDays, arrivingOn, buildModel, categoryOf, creditOf, departingOn,
  floorOf, linenDue, nightsSoFar, stayingOn, tracesOn, visibleOn, type Guest, type Model,
} from "./belegung";
import { arrivalsPdf, departuresPdf, forecastPdf, inhousePdf, tracesPdf } from "./pdf";

const ROOT = process.cwd();
const OUT_JSON = join(ROOT, "docs", "simulation", "v3", "belegung.json");
const OUT_T1 = join(ROOT, "docs", "simulation", "v3", "tag1", "opera");
const checkOnly = process.argv.includes("--check");

const guestJson = (g: Guest, rolle: string) => ({
  id: g.id, rolle, anrede: g.salutation, titel: g.title, nachname: g.last, vorname: g.first, nationalitaet: g.nat, sprache: g.lang,
  anreise: g.arr, abreise: g.dep, naechteBisher: Math.max(0, nightsSoFar(g, DAYS[0])), ankunftszeit: g.arrTime, vip: g.vip || null, erwachsene: g.adl, kinder: g.chl,
  firma: g.company || null, gruppe: g.group,
});

function dayJson(m: Model, d: number) {
  const T = DAYS[d - 1];
  const dnd = d === 1 ? { [m.marks.dnd.room]: [`DND ab ${m.marks.dnd.time} (Drehbuch, nicht in Opera)`] } : {};
  const notes: Record<string, string[]> = {};
  const note = (room: string, s: string) => (notes[room] ??= []).push(s);
  if (d === 1) {
    note(m.marks.vipFrueh.room, `VIP-Anreise geplant ${m.marks.vipFrueh.plannedArrival}, kommt laut Drehbuch ${m.marks.vipFrueh.earlyArrival} (FO-Anruf 10:45)`);
    note(m.marks.lateCheckout.room, "Late Check-out Wunsch 14:00 nur als Trace; FO trägt ihn um 11:00 von Hand ein");
    note(m.marks.reinigungAb13.room, "Reinigung erst ab 13 Uhr (Trace)");
  }
  if (d === 2) for (const r of m.marks.gruppe.rooms) note(r, `Gruppe ${GROUP.name}: Bus ${GROUP.busAnkunft}`);
  if (d === 3) note(m.marks.reinigungAb13.room, "Reinigung erst ab 13 Uhr (Trace, Wunsch besteht weiter)");
  const zimmer = ROOM_LIST.map((r) => {
    const dep = m.guests.find((g) => g.room === r.number && departingOn(g, T));
    const stay = m.guests.find((g) => g.room === r.number && stayingOn(g, T));
    const arr = m.guests.find((g) => g.room === r.number && arrivingOn(g, T));
    const status = dep ? "Abreise" : stay ? "Bleiber" : arr ? "Anreise" : "frei";
    const gs = [dep && guestJson(dep, "abreisend"), stay && guestJson(stay, "bleibend"), arr && guestJson(arr, "anreisend")].filter(Boolean);
    const involved = [dep, stay, arr].filter((g): g is Guest => !!g);
    return {
      nummer: r.number, etage: r.floor, kategorie: r.category, credit: r.credit, status, sameDayTurn: !!(dep && arr),
      waeschewechsel: !!(stay && linenDue(stay, T)), vip: involved.some((g) => g.vip), allergikerZimmer: ALLERGY_ROOMS.includes(r.number),
      allergieGast: involved.some((g) => g.traces.some((t) => t.code === "ALG")), dndHinweise: dnd[r.number] ?? [], hinweise: notes[r.number] ?? [], gaeste: gs,
    };
  });
  const traces = tracesOn(m, T).map((t) => ({ zimmer: t.guest.room, gastId: t.guest.id, abteilung: t.dept, code: t.code, text: t.text, datum: t.date, markierung: t.marker ?? null }));
  const nightBefore = m.guests.filter((g) => g.arr < T && g.dep >= T);
  const tonight = m.guests.filter((g) => g.arr <= T && g.dep > T);
  const c = (s: string) => zimmer.filter((z) => z.status === s).length;
  const summen = {
    belegtNachtDavor: nightBefore.length, abreisen: c("Abreise"), davonSameDayTurns: zimmer.filter((z) => z.sameDayTurn).length,
    anreisen: m.guests.filter((g) => arrivingOn(g, T)).length, anreisenInFreieZimmer: c("Anreise"), bleiber: c("Bleiber"),
    belegtHeuteNacht: tonight.length, freiHeuteNacht: INVENTORY - tonight.length, freiAmMorgen: c("frei"), zuReinigen: c("Abreise") + c("Bleiber"),
    waeschewechsel: zimmer.filter((z) => z.waeschewechsel).length, vipZimmer: zimmer.filter((z) => z.vip).length,
    vipGaesteInListen: m.guests.filter((g) => visibleOn(g, T) && g.vip).length,
    personenHeuteNacht: tonight.reduce((a, g) => a + g.adl + g.chl, 0), credits: Math.round(zimmer.filter((z) => z.status === "Abreise" || z.status === "Bleiber").reduce((a, z) => a + z.credit, 0) * 100) / 100,
    traces: traces.length, tracesJeAbteilung: traces.reduce<Record<string, number>>((a, t) => ((a[t.abteilung] = (a[t.abteilung] ?? 0) + 1), a), {}),
    auslastungHeuteNachtPct: Math.round((tonight.length / INVENTORY) * 10000) / 100,
  };
  return { tag: d, datum: T, wochentag: WEEKDAY_DE[d - 1], drehbuch: DREHBUCH[d - 1], summen, zimmer, traces };
}

async function read<T>(name: string, bytes: Uint8Array, day: string) {
  const list = await loadList(name, bytes);
  const r = parseList(list.type!, list, { today: day, expectedDate: day, roomInventory: INVENTORY });
  return { type: list.type, rows: r.rows as unknown as T[], issues: r.issues, reportDate: r.reportDate };
}

async function main() {
  const m = buildModel();
  const days = [1, 2, 3].map((d) => dayJson(m, d));
  const problems: string[] = [];
  const must = (ok: boolean, msg: string) => { if (!ok) problems.push(msg); };

  // ── Modell-Prüfungen (Drehbuch) ──
  const [t1, t2, t3] = days;
  must(t1.summen.belegtNachtDavor === 87 && t1.summen.abreisen === 25 && t1.summen.bleiber === 62 && t1.summen.anreisen === 22, `Tag 1 Summen falsch: ${JSON.stringify(t1.summen)}`);
  must(Math.abs(t2.summen.belegtHeuteNacht - 138) <= 2, `Tag 2 belegt ${t2.summen.belegtHeuteNacht} statt ~138`);
  must(Math.abs(t3.summen.belegtHeuteNacht - 123) <= 2, `Tag 3 belegt ${t3.summen.belegtHeuteNacht} statt ~123`);
  must(t1.summen.vipGaesteInListen === 3, `Tag 1: ${t1.summen.vipGaesteInListen} VIP in den Listen statt 3`);
  must(t3.zimmer.filter((z) => m.marks.gruppe.rooms.includes(z.nummer)).every((z) => z.status === "Bleiber"), "Tag 3: Gruppe nicht komplett Bleiber");
  must(m.marks.gruppe.rooms.length === 28, "Gruppe hat nicht 28 Zimmer");
  for (const d of [1, 2, 3]) {
    const T = DAYS[d - 1];
    for (const r of ROOM_LIST) must(m.guests.filter((g) => g.room === r.number && g.arr <= T && g.dep > T).length <= 1, `Doppelbelegung ${r.number} am ${T}`);
  }
  must(m.guests.every((g) => ROOM_LIST.some((r) => r.number === g.room)), "Gast in Zimmer außerhalb ROOM_LIST");
  const z1 = (n: string) => t1.zimmer.find((z) => z.nummer === n)!;
  must(z1(m.marks.vipFrueh.room).sameDayTurn && ["Suite", "Deluxe Suite"].includes(categoryOf(m.marks.vipFrueh.room)), "VIP-Suite ist kein Suite-Turn");
  must(z1("214").status === "Bleiber", "214 ist kein Bleiber");
  must(z1(m.marks.lateCheckout.room).status === "Abreise" && !z1(m.marks.lateCheckout.room).sameDayTurn, "Late-Check-out-Zimmer ist keine reine Abreise");
  must(z1(m.marks.reinigungAb13.room).status === "Bleiber", "ab-13-Zimmer ist kein Bleiber");
  must(z1("218").status !== "frei" && z1("219").status !== "frei", "Allergiker-Zimmer nicht belegt");
  must(t1.traces.length >= 10 && t1.traces.length <= 15, `Tag 1: ${t1.traces.length} Traces`);
  // Wäschewechsel-Zyklus fortgeschrieben: unabhängig nachrechnen
  for (const day of days) for (const z of day.zimmer) {
    const g = m.guests.find((x) => x.room === z.nummer && stayingOn(x, day.datum));
    must(z.waeschewechsel === !!(g && ((Date.parse(day.datum) - Date.parse(g.arr)) / 86400000) % LINEN_CYCLE === 0), `Wäsche ${z.nummer} ${day.datum}`);
  }

  // ── Tag 1: PDFs erzeugen und mit dem App-Parser lesen ──
  const T = DAYS[0];
  const lists = { departures: await departuresPdf(m, T), arrivals: await arrivalsPdf(m, T), forecast: await forecastPdf(m, T), traces: await tracesPdf(m, T), inhouse: await inhousePdf(m, T) };
  const dep = await read<DepartureRow>("departures.pdf", lists.departures.bytes, T);
  const arr = await read<ArrivalRow>("arrivals.pdf", lists.arrivals.bytes, T);
  const fc = await read<ForecastDayRow>("forecast.pdf", lists.forecast.bytes, T);
  const trc = await read<TraceRow>("traces.pdf", lists.traces.bytes, T);
  const inh = await read<InHouseRow>("inhouse.pdf", lists.inhouse.bytes, T);
  const expected = { departures: lists.departures.rows.length, arrivals: t1.summen.anreisen, forecast: lists.forecast.rows.filter((r) => r.date >= T).length, traces: t1.summen.traces, inhouse: t1.summen.belegtNachtDavor };
  const wantType = { departures: "DEPARTURES", arrivals: "ARRIVALS", forecast: "FORECAST", traces: "TRACES", inhouse: "INHOUSE" };
  const parsed = { departures: dep, arrivals: arr, forecast: fc, traces: trc, inhouse: inh };
  const table: string[] = ["| Liste | erwartet | gelesen | Typ erkannt | Warnungen |", "|---|---|---|---|---|"];
  for (const k of Object.keys(expected) as (keyof typeof expected)[]) {
    const p = parsed[k];
    const crit = p.issues.filter((i) => i.severity === "CRITICAL");
    const warn = p.issues.filter((i) => i.severity !== "CRITICAL").map((i) => `${i.severity === "INFO" ? "Info" : "Warnung"} ${i.code}`);
    table.push(`| ${k}.pdf | ${expected[k]} | ${p.rows.length} | ${p.type === wantType[k] ? `ja (${p.type})` : `NEIN (${p.type})`} | ${[...crit.map((i) => `CRITICAL ${i.code}`), ...new Set(warn)].join(", ") || "keine"} |`);
    must(p.type === wantType[k], `${k}: Typ ${p.type}`);
    must(p.rows.length === expected[k], `${k}: ${p.rows.length} Zeilen gelesen, erwartet ${expected[k]}`);
    must(!crit.length, `${k}: CRITICAL ${crit.map((i) => i.code).join(", ")}`);
    must(p.reportDate === T, `${k}: Druckdatum ${p.reportDate}`);
  }
  // Nachnamen (inkl. Umlaute, Titel, fehlender Vorname) richtig gelesen?
  const nameCheck = (what: string, got: { room: string; guest: { lastName: string } | null }[], want: { room: string; lastName: string }[]) => {
    const bad = want.filter((w, i) => got[i]?.room !== w.room || got[i]?.guest?.lastName !== w.lastName);
    must(!bad.length, `${what}: ${bad.length} Namen/Zimmer weichen ab (z. B. Zimmer ${bad[0]?.room})`);
  };
  nameCheck("In-House", inh.rows, lists.inhouse.rows);
  nameCheck("Arrivals", arr.rows, lists.arrivals.rows);
  nameCheck("Departures", dep.rows, lists.departures.rows);
  // Tagesplan der App aus den gelesenen Listen = Modell?
  const plan = deriveDayPlan({ date: T, departures: dep.rows, arrivals: arr.rows, inHouse: inh.rows, linenCycleDays: LINEN_CYCLE });
  for (const i of plan.issues) problems.push(`Tagesplan: ${i.code} — ${i.message}`);
  const of = (t: string) => plan.rooms.filter((r) => r.cleaningType === t).map((r) => r.room).sort();
  const zs = (s: string, f: (z: (typeof t1.zimmer)[number]) => boolean = () => true) => t1.zimmer.filter((z) => z.status === s && f(z)).map((z) => z.nummer).sort();
  const eq = (what: string, a: unknown, b: unknown) => must(JSON.stringify(a) === JSON.stringify(b), `${what}: App ${JSON.stringify(a)} ≠ Modell ${JSON.stringify(b)}`);
  eq("Same-Day-Turns", of("SAME_DAY_TURN"), zs("Abreise", (z) => z.sameDayTurn));
  eq("Abreisen ohne Turn", of("DEPARTURE"), zs("Abreise", (z) => !z.sameDayTurn));
  eq("Bleiber", of("STAYOVER"), zs("Bleiber"));
  eq("Anreisen in freie Zimmer", of("ARRIVAL"), zs("Anreise"));
  eq("Wäschewechsel", plan.rooms.filter((r) => r.laundryDue).map((r) => r.room).sort(), t1.zimmer.filter((z) => z.waeschewechsel).map((z) => z.nummer).sort());
  eq("belegt heute Nacht", plan.figures.eveningOccupancy, t1.summen.belegtHeuteNacht);
  eq("VIP-Anreisen", arr.rows.filter((r) => r.vip).map((r) => r.room).sort(), m.marks.vipTag1.filter((v) => v.status.startsWith("Anreise")).map((v) => v.room).sort());
  eq("Late Check-out im Report", dep.rows.filter((r) => r.depDate === T && lateCheckoutFrom(r.depTime, 660)).map((r) => r.room), []);
  const f0 = fc.rows.find((r) => r.date === T);
  eq("Forecast Mo (belegt/Anr./Abr.)", f0 && [f0.occupiedRooms, f0.arrivals, f0.departures], [t1.summen.belegtHeuteNacht, t1.summen.anreisen, t1.summen.abreisen]);
  eq("History So (belegt, PDF-Zeile; App verwirft History)", lists.forecast.rows.find((r) => r.date === addDays(T, -1))?.occ, 87);
  for (const [i, d] of [[1, t2], [2, t3]] as const) {
    const r = fc.rows.find((x) => x.date === DAYS[i]);
    eq(`Forecast ${d.wochentag}`, r && [r.occupiedRooms, r.arrivals, r.departures], [d.summen.belegtHeuteNacht, d.summen.anreisen, d.summen.abreisen]);
  }
  // Plausibilitätsprüfung der App (wie nach dem Import) — Ergebnis nur berichten
  const plaus = checkPlausibility({ date: T, inventory: INVENTORY, forecast: f0 ?? null, inHouse: inh.rows, arrivals: arr.rows, departures: dep.rows,
    plan: { occupied: plan.figures.eveningOccupancy, arrivals: plan.figures.arrivals, departures: plan.figures.departures }, unknownRooms: [] });

  // ── Schreiben ──
  const json = (x: unknown) => JSON.stringify(x, null, 1) + "\n";
  const belegung = {
    hinweis: "Erfundener Hausbestand der Simulation v3 — keine echten Gäste, keine Altersangaben.",
    erzeugtMit: "npx tsx scripts/simulation/v3/opera/generate.ts", seed: SEED, zimmerAktiv: INVENTORY,
    hausHinweise: ["307 ist nicht aktiv (nicht in ROOM_LIST)", "Etage 5 = 514–535, 501–512 gibt es nicht", "Allergiker-Zimmer laut Grundriss: 218, 219", `Wäschewechsel alle ${LINEN_CYCLE} Nächte ab Anreise (auch Anreise vor Mo)`],
    sonderzimmerTag1: {
      vipFrueh: { room: m.marks.vipFrueh.room, plannedArrival: m.marks.vipFrueh.plannedArrival, earlyArrival: m.marks.vipFrueh.earlyArrival, kategorie: categoryOf(m.marks.vipFrueh.room), guestId: m.marks.vipFrueh.guestId },
      lateCheckout: m.marks.lateCheckout, reinigungAb13: m.marks.reinigungAb13, dnd: m.marks.dnd, allergiker: m.marks.allergiker, vip: m.marks.vipTag1,
    },
    gruppeTag2: m.marks.gruppe,
    tage: days,
    gaeste: m.guests.map((g) => ({ ...guestJson(g, "-"), rolle: undefined, zimmer: g.room, etage: floorOf(g.room), credit: creditOf(g.room),
      traces: g.traces.map((t) => ({ datum: t.date, abteilung: t.dept, code: t.code, text: t.text })) })),
  };
  const tableMd = table.join("\n");
  const readme = [
    "# Opera-Listen Tag 1 (Mo 07.12.2026) — Simulation v3",
    "",
    "**Alle Gäste sind erfunden.** Erzeugt aus dem deterministischen Belegungsmodell `scripts/simulation/v3/opera/belegung.ts` (Seed " + SEED + ")",
    "mit dem Layout der v2-Testlisten (`scripts/simulation/opera/pdf.ts`, kopiert nach `scripts/simulation/v3/opera/pdf.ts`). Gesamtmodell Mo–Mi: `docs/simulation/v3/belegung.json`.",
    "",
    "Neu erzeugen (im Worktree): `npx tsx scripts/simulation/v3/opera/generate.ts` — nur prüfen: `… --check`.",
    "",
    "| Datei | Inhalt |",
    "|---|---|",
    "| departures.pdf | Abreisen 07.–09.12. (Opera-Stand 06:31) |",
    "| arrivals.pdf | Anreisen 07.12. mit Traces |",
    "| forecast.pdf | History and Forecast 04.12.–20.12. (History 04.–06.12., So 06.12. = 87 belegt; Forecast ab 07.12., Di/Mi passend zum Modell; die App liest nur die 14 Forecast-Zeilen) |",
    "| traces.pdf | Traces 07.12. (alle offen) |",
    "| inhouse.pdf | Belegung der Nacht So→Mo (87 Zimmer, alle CKIN, inkl. der 25 Abreisen) |",
    "",
    "## Prüfung mit dem App-Parser (src/lib/import)",
    "",
    tableMd,
    "",
    `Tagesplan der App aus den gelesenen Listen: ${plan.figures.departures} Abreisen (davon ${of("SAME_DAY_TURN").length} Same-Day-Turns), ${plan.figures.stayovers} Bleiber, ${plan.figures.arrivals} Anreisen, belegt heute Nacht ${plan.figures.eveningOccupancy}, Wäschewechsel ${plan.rooms.filter((r) => r.laundryDue).length}.`,
    "",
    "Plausibilitätsprüfung der App (nicht blockierend):",
    ...(plaus.length ? plaus.map((p) => `- ${p.key}: ${p.message}`) : ["- keine Befunde"]),
    "",
    plaus.length ? "Hinweis: Die App erwartet in der In-House-Liste auch die heutigen Anreisen (RESV). Eine reine Nacht-So→Mo-Liste (nur CKIN) führt deshalb zu diesen Befunden — gewollt für die Simulation, Befund-Kandidat." : "",
    "",
  ].join("\n");
  if (!checkOnly) {
    mkdirSync(OUT_T1, { recursive: true });
    writeFileSync(OUT_JSON, json(belegung));
    for (const [k, l] of Object.entries(lists)) writeFileSync(join(OUT_T1, `${k}.pdf`), l.bytes);
    writeFileSync(join(OUT_T1, "README.md"), readme);
  }
  console.log(tableMd);
  console.log("\nSummen:", days.map((d) => `${d.wochentag} ${dmy(d.datum)}: NachtDavor ${d.summen.belegtNachtDavor}, Abr ${d.summen.abreisen} (Turns ${d.summen.davonSameDayTurns}), Anr ${d.summen.anreisen}, Bleiber ${d.summen.bleiber}, belegt ${d.summen.belegtHeuteNacht}, Wäsche ${d.summen.waeschewechsel}, Traces ${d.summen.traces}`).join("\n        "));
  console.log("Sonderzimmer:", JSON.stringify({ vip: m.marks.vipTag1.map((v) => v.room), vipFrueh: m.marks.vipFrueh.room, lco: m.marks.lateCheckout.room, ab13: m.marks.reinigungAb13.room, dnd: m.marks.dnd.room }));
  console.log("Plausibilität:", plaus.length ? plaus.map((p) => p.message).join(" | ") : "ok");
  console.log(problems.length ? `\n✖ ${problems.length} Abweichung(en):\n` + problems.join("\n") : `\n✔ Modell und 5 Listen geprüft${checkOnly ? " (nur geprüft)" : ", Dateien geschrieben"}`);
  process.exit(problems.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
