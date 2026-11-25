# Simulation v3 – Runner (Block A, Tag 1)

Spielt Mo 07.12.2026 nach `docs/simulation/v3/drehbuch_blockA_tag1.md` gegen eine laufende StayClean-Instanz.
Alle Rollen handeln **nur über dieselben HTTP-Routen bzw. Live-Ereignisse wie die echte Oberfläche** – nie direkt in der DB.
Ein 403/404 oder ein fehlender Weg wird als Befund-Kandidat notiert, nicht umgangen. Im Protokoll stehen keine Gastnamen
(nur Zimmernummern und Fehler-Codes der App, nie ihre Fehlertexte).

## Start

```bash
# mit Simon-Karten (Simon plant selbst als DM)
npm run sim:tag -- 1

# Trockenlauf: Ausgabe nach docs/simulation/v3/tag1/trocken/
npm run sim:tag -- 1 --trocken --ohne-karten --faktor 10

# Ausschnitt
npm run sim:tag -- 1 --von 10:30 --bis 12:00
```

| Schalter | Wirkung |
|---|---|
| `--trocken` | Ausgabe in `docs/simulation/v3/tag1/trocken/` |
| `--faktor N` | Uhr-Faktor nach Planbestätigung (Standard 3) |
| `--von HH:MM` | Uhr auf diese Sim-Zeit stellen, frühere Ereignisse werden übersprungen |
| `--bis HH:MM` | bei dieser Sim-Zeit anhalten (Uhr pausieren, Zustand schreiben); Standard 17:31 |
| `--ohne-karten` | Karten nur protokollieren; der Runner plant als DM selbst (5 PDFs importieren, Team, Etagen, Vorschlag, bestätigen; 07:40 Krankmeldung + Umverteilung; 10:45 VIP-Ankunft vorziehen) |

Zugänge: `.env.simulation` mit `SIM_BASE_URL`, `SIM_CONTROL_TOKEN`. Gesucht wird `SIM_ENV_FILE` → `./.env.simulation` →
Hauptordner des Repos (`git rev-parse --git-common-dir`). Das Token wird nie ausgegeben. `SIM_AUSGABE=<ordner>` leitet die
Ausgabe um (nur für lokale Tests).

Befehle während des Laufs (Zeile + Enter): `w` weiter (Karte erledigt) · `p` Pause an/aus · `F <Text>` Fehler ·
`R1`–`R3 <Text>` Reibung (3 = stark) · `I <Text>` Idee · `?` Status (Sim-Zeit, offene Zimmer je HK, letzte Ereignisse).
Eingaben landen mit Sim-Zeit in `simon-feedback.md`. Strg+C: Uhr wird pausiert, `zustand-ende.json` und `messwerte.md` geschrieben.

## Zeit

Einzige Zeitquelle ist `GET /api/sim/clock` (alle 3 s, dazwischen hochgerechnet). Start: `--von` → `set`; sonst, wenn die Uhr
nicht auf dem 07.12. steht, `set 2026-12-07T07:00`; sonst Wiedereinstieg (frühere Ereignisse übersprungen). Planung 1:1, sobald
`GET /api/import/status` `plan.confirmed` meldet → `faktor 3` (bzw. `--faktor`). Jede Simon-Karte: `pause` → Karte → `w` → `weiter`.

## Rollen und Zeiten

| Drehbuch | Seed-Nutzer | Level | Schicht | Pause |
|---|---|---|---|---|
| Anna | Aylin Kaya | 3 | 09:00–17:30 | 12:00–12:30 |
| Maria | Maria Silva | 2 | krank ab 07:40 (Runner meldet nichts für sie) | – |
| Petra | Petra Novak | 3 | 09:00–17:30 | 12:30–13:00 |
| Lucia | Lucia Ferrari | 2 | 09:00–17:30 | 12:30–13:00, meldet Pausenende nicht (bis Anstoß, spätestens 13:45) |
| Sofia | Sena Demir | 2 | 09:00–17:30 | 12:00–12:30 |
| Jana | Elena Popescu | 1 | 09:00–17:30 | 13:00–13:30 |
| Tim | Joanna Kowalska | Trainee | 09:00–13:00 | – |
| Supervisor / Hausmann / Technik / FO / DM | Lukas Hoffmann / Hans Bauer / Erik Weber / Felix Ott / Diana Maier | | | |

HK-Logik: nächstes Zimmer live aus `GET /api/lists/housekeeper` (Reihenfolge des HK-Bildschirms), DND / „Reinigung ab“ /
nicht ausgecheckte Abreise überspringen und später erneut. Teammeeting 09:00–09:10 (Annahme), danach erste Zimmer.
Kein neues Zimmer, wenn es nicht mehr in die Schicht passt (+10 Min Kulanz). Zimmerzeit nach Drehbuch: 45 (Abreise) / 25
(Bleiber) × Credit, + Wäschewechsel 10, VIP 15, Allergiker 10, Weg 2, Etagenwechsel 5; Level 1 × 1,25, Trainee × 1,4;
± 20 % je Zimmer (Seed aus `belegung.json`). Annahmen: freies Anreisezimmer 10 × Credit, Nacharbeit 10 Min.

## Ablauf

| Sim-Zeit | Ereignis | Wer / Route |
|---|---|---|
| 07:00 | Karte 1 – Tagesplan (Stoppuhr) | Simon bzw. Auto-DM: Import + Planung |
| 07:30–12:00 | Check-outs (60 % 10–12 Uhr, 430 um 10:30, 317 um 14:00) | FO `POST /api/rooms/:id/checkout` |
| 07:40 | Karte 2 – Maria krank | Auto-DM: `POST /api/housekeepers/:id/absent`, Umverteilung bestätigen |
| ≤ 08:30 | Plan bestätigt → Faktor 3 | Runner erkennt `plan.confirmed` |
| 09:00 | Karte 3 – Teammeeting; Messung Credit-Spanne, Listen erkannt | HK-Listen |
| 09:15+ | Abnahmen alle 5 Sim-Min (≈ 10 Min nach CLEAN) | Supervisor `POST /api/rooms/:id/status INSPECTED` |
| 09:30 | Gast 214 DND (2 Std.) | Gast `POST /api/guest/r/:code/dnd` |
| 10:15 | HK meldet „Dusche tropft“ → Technik ACK → IN_PROGRESS → RESOLVED | HK `…/defects`, Technik `PATCH /api/workorders/:id` |
| 10:45 | Karte 4 – VIP 430 kommt 11:30 | Auto-DM: `PATCH /api/arrivals/:id {eta, earlyCheckIn, neededNow}` |
| 11:00 | Late Check-out 317 bis 14:00 von Hand | FO `PATCH /api/rooms/:id/late-checkout` |
| 11:30 | Karte 5 – Messung 430; FO checkt 430 ein, sobald INSPECTED | FO `PATCH /api/arrivals/:id CHECKED_IN` |
| 11:45 | Prüfung: DND 214 abgelaufen? | DM `GET /api/rooms` |
| 12:00–13:30 | Pausen (Zimmer-Pause BREAK) | HK `POST /api/work/pause` |
| 12:30 | Supervisor lehnt eine Abnahme ab (PICKUP + Notiz) | Supervisor |
| 13:00 | Tim Schichtende; Gast 115 „Reinigung ab 13 Uhr“ | Gast `POST /api/guest/r/:code/clean-request` |
| 14:00+ | Check-ins für bezugsfertige Zimmer alle 10 Sim-Min | FO |
| 16:30 | Karte 6 – Restzimmer | |
| 17:30 | Karte 7 – Tagesabschluss; Messung offene Zimmer | |

Live-Kanal: Socket.IO als DM (und Lucia). Kommt nach DND, Mangel, Late Check-out, Reinigungswunsch binnen 20 s kein
passendes Ereignis beim DM → Befund-Kandidat.

## Routen (Aktion → Route · Rolle · Quelle)

Die vollständige Tabelle steht im Kopf von `runner.ts`. Kurz:

| Aktion | Route | Rolle | Quelle |
|---|---|---|---|
| Login | `GET/POST /api/auth/dev-login` | alle | Schnell-Login |
| Uhr | `GET/POST /api/sim/clock` | Regie | S0 |
| Import | `POST /api/import/batches`, `…/:id/apply` | DM | `useImportSession.ts` |
| Planung | `/api/planung/team`, `/api/planung/floors`, `/api/dayplan/merge`, `/api/autoplan/propose|confirm` | DM | `usePlanungFlow.ts` |
| Krank / Umverteilung | `POST /api/housekeepers/:id/absent`, `/api/redistribution`; ohne Vorschlag (Regel 11) von Hand `POST /api/rooms/:id/assign` | DM / Supervisor | Team, Supervisor-Karten, `usePlanningFloorPlan.ts` |
| HK-Liste / Status / Pause / Mangel | `GET /api/lists/housekeeper`, `POST /api/rooms/:id/status`, `POST /api/work/pause`, `POST /api/rooms/:id/defects` | HK | `attendant/view.tsx` |
| Abnahme | `GET /api/rooms`, `POST /api/rooms/:id/status` | Supervisor | Board |
| Auftrag | `GET /api/workorders`, `PATCH /api/workorders/:id` | Technik | Technik |
| Check-out / Late / Check-in | `/api/front-office/departures`, `/api/rooms/:id/checkout`, `/api/rooms/:id/late-checkout`, `/api/arrivals` | FO | FO-Bildschirm |
| Gast | `GET /api/rooms/guest-access` (Code), `POST /api/guest/r/:code/{dnd,clean-request}` | Gast | Gastseite |

Ohne Weg in der App (→ Befund-Kandidat): persönliche Pause ohne begonnenes Zimmer, Erinnerung an Pausenende,
Teammeeting/Ansage, Nutzer anlegen.

## Ausgabe

`docs/simulation/v3/tag1/` (bzw. `…/trocken/`): `protokoll.md` (Sim-Zeit | Rolle | Methode Route | HTTP-Status | Zimmer | Notiz),
`befunde-roh.md`, `messwerte.md` (1–9; Noten/Reaktion „von Simon“), `simon-feedback.md`, `zustand-ende.json`.

## Prüfen

```bash
npx tsx scripts/simulation/v3/selftest.ts   # offline, Mock-HTTP auf 127.0.0.1
```
Lokal gegen eine Wegwerf-DB: `DATABASE_URL=file:<tmp>/v3.db npx prisma db push --skip-generate && npx tsx prisma/seed.ts`,
dann `node server.js` mit `SIMULATION_MODE=true SIM_ALLOWED=preview SIM_CONTROL_TOKEN=<lokal> ALLOW_DEV_LOGIN=true PORT=3197`
und `SIM_ENV_FILE=<tmp>/local.env SIM_AUSGABE=<tmp>/out npm run sim:tag -- 1 --ohne-karten --faktor 40`.
