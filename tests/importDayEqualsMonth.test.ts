import { describe, expect, it } from "vitest";
import * as build from "@/lib/import/sample/build";
import { loadList, parseList } from "@/lib/import/readFile";
import { todayScenario } from "@/lib/import/sample/scenario";

/**
 * Regression 12.12.2026: an Tagen mit Tag = Monat lieferte TRACES DATE_AMBIGUOUS, obwohl beide Lesarten dasselbe Datum ergeben.
 * Am 1.1. bleibt ARRIVALS echt mehrdeutig (Abreise „01/03/27“ = 3. Januar oder 1. März, Druckdatum passt in beiden Lesarten)
 * → dort muss weiter in der Vorschau bestätigt werden.
 */
const ROOMS = Array.from({ length: 20 }, (_, i) => String(101 + i));
const LISTS = { TRACES: build.buildTracesPdf, ARRIVALS: build.buildArrivalsPdf, DEPARTURES: build.buildDeparturesPdf, FORECAST: build.buildForecastPdf } as const;

describe("Opera-Listen an Tagen mit Tag = Monat", () => {
  for (const day of ["2026-11-11", "2026-12-12", "2027-01-01"]) {
    it(`${day}: kein kritischer Datumsbefund`, async () => {
      const sc = todayScenario(day, ROOMS, 145);
      for (const [type, fn] of (Object.entries(LISTS) as [keyof typeof LISTS, (typeof LISTS)[keyof typeof LISTS]][]).filter(([t]) => !(day === "2027-01-01" && t === "ARRIVALS"))) {
        const r = parseList(type, await loadList("x.pdf", await fn(sc)), { today: day });
        expect(r.issues.filter((i) => i.severity === "CRITICAL").map((i) => i.code), type).toEqual([]);
      }
    });
  }
  it("2027-01-01: ARRIVALS bleibt echt mehrdeutig (Bestätigung nötig)", async () => {
    const sc = todayScenario("2027-01-01", ROOMS, 145);
    const r = parseList("ARRIVALS", await loadList("x.pdf", await build.buildArrivalsPdf(sc)), { today: "2027-01-01" });
    expect(r.issues.map((i) => i.code)).toContain("DATE_AMBIGUOUS");
  });
});
