# Opera-Listen Tag 1 (Mo 07.12.2026) — Simulation v3

**Alle Gäste sind erfunden.** Erzeugt aus dem deterministischen Belegungsmodell `scripts/simulation/v3/opera/belegung.ts` (Seed 20261207)
mit dem Layout der v2-Testlisten (`scripts/simulation/opera/pdf.ts`, kopiert nach `scripts/simulation/v3/opera/pdf.ts`). Gesamtmodell Mo–Mi: `docs/simulation/v3/belegung.json`.

Neu erzeugen (im Worktree): `npx tsx scripts/simulation/v3/opera/generate.ts` — nur prüfen: `… --check`.

| Datei | Inhalt |
|---|---|
| departures.pdf | Abreisen 07.–09.12. (Opera-Stand 06:31) |
| arrivals.pdf | Anreisen 07.12. mit Traces |
| forecast.pdf | History and Forecast 04.12.–20.12. (History 04.–06.12., So 06.12. = 87 belegt; Forecast ab 07.12., Di/Mi passend zum Modell; die App liest nur die 14 Forecast-Zeilen) |
| traces.pdf | Traces 07.12. (alle offen) |
| inhouse.pdf | Belegung der Nacht So→Mo (87 Zimmer, alle CKIN, inkl. der 25 Abreisen) |

## Prüfung mit dem App-Parser (src/lib/import)

| Liste | erwartet | gelesen | Typ erkannt | Warnungen |
|---|---|---|---|---|
| departures.pdf | 65 | 65 | ja (DEPARTURES) | Info DATE_BY_REPORT_DATE, Info DATE_FORMAT_DIFFERS, Warnung PERIOD_SHORT |
| arrivals.pdf | 22 | 22 | ja (ARRIVALS) | Info DATE_FORMAT_DIFFERS |
| forecast.pdf | 14 | 14 | ja (FORECAST) | keine |
| traces.pdf | 14 | 14 | ja (TRACES) | Info DATE_BY_REPORT_DATE, Info DATE_FORMAT_DIFFERS |
| inhouse.pdf | 87 | 87 | ja (INHOUSE) | Info DATE_FORMAT_DIFFERS |

Tagesplan der App aus den gelesenen Listen: 25 Abreisen (davon 6 Same-Day-Turns), 62 Bleiber, 22 Anreisen, belegt heute Nacht 84, Wäschewechsel 24.

Plausibilitätsprüfung der App (nicht blockierend):
- OCCUPIED: In-House zeigt 62 belegt, Forecast erwartet 84.
- ARRIVALS: In-House (RESV) zeigt 0 Anreisen, Forecast erwartet 22.
- PERSONS: In-House zeigt 105 Personen, Forecast erwartet 145.
- OCCUPANCY: In-House ergibt 42,76 % Auslastung (62 von 145 − 0 außer Betrieb), Forecast erwartet 57,93 %.

Hinweis: Die App erwartet in der In-House-Liste auch die heutigen Anreisen (RESV). Eine reine Nacht-So→Mo-Liste (nur CKIN) führt deshalb zu diesen Befunden — gewollt für die Simulation, Befund-Kandidat.
