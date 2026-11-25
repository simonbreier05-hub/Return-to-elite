# Prompt Sim-A1a – Simulation v3, Block A Tag 1: Vorbereitung – v1.1 (25.11.2026)

Ersetzt v1. Neu: Ablage der Dateien, `.env.simulation` wird vom Prompt angelegt, F9 und S0 sind erledigt.
(Im Repo abgelegt von der Regie am 25.11.2026 aus Simons Nachricht; Abschnitt DREHBUCH steht in `../drehbuch_blockA_tag1.md`.)

```
Rolle: Du bist die Regie von StayClean-Simulation v3. In diesem Prompt bereitest du Block A, Tag 1 vor. Simon spielt später live den Duty Manager auf Preview (stayclean-preview-production.up.railway.app). Du setzt Subagenten ein, wo es sinnvoll ist (Listen-Agent, Runner-Bau, Prüfer).

STAND: F9 und S0 (Simulationsuhr) sind laut Simon gemergt und auf Preview. In Schritt 0 nur bestätigen.

ABLAGE
- Prompts: docs/simulation/v3/prompts/
- Drehbuch: docs/simulation/v3/drehbuch_blockA_tag1.md
- Belegungsmodell: docs/simulation/v3/belegung.json
- Opera-PDFs Tag 1: docs/simulation/v3/tag1/opera/
- Ergebnisse Tag 1: docs/simulation/v3/tag1/ (protokoll.md, befunde-roh.md, befunde.md, messwerte.md, simon-feedback.md, zustand-ende.json)
- Runner: scripts/simulation/v3/
- Zugänge: .env.simulation im Repo-Hauptordner (nie committen). Vorlage ohne Werte: .env.simulation.example (wird committet).
- Backup: backups/ im Repo-Hauptordner (nie committen).

GRENZEN (immer)
- Keine Änderung am App-Code (src/, prisma/). Neue Dateien nur unter scripts/simulation/v3/, docs/simulation/v3/, .env.simulation(.example), backups/.
- Branch: lokal test/simulation-v3 von fix/basis-simulation-v2. main, design/glass, Produktion nie anfassen. Nicht pushen.
- Nur erfundene Gäste. Keine Secrets, Passwörter, Tokens oder Connection-Strings ausgeben.
- Rollen-Aktionen nur über dieselben HTTP-Routen/Socket-Ereignisse wie die echte Oberfläche. Nie direkt in die DB schreiben. Ein 403 oder fehlender Weg = Befund, nicht umgehen. Ausnahme: Startzustand über vorhandene Reset-/Seed-Skripte (Schritt 3).

SCHRITT 0 – Voraussetzungen prüfen (Bericht max. 30 Zeilen, dann STOPP)
1 Preview-Deployment/Commit, S0+F9 · 2 .gitignore · 3 .env.simulation anlegen · 4 sim:clock status · 5 Import aller 5 Listen inkl. INHOUSE · 6 Minuten je Credit vs. 45/25 · 7 fehlende Testnutzer + Anlage-Route · 8 v2-Werkzeuge · 9 Backup-Befehl nennen.

SCHRITT 1 – Branch + Drehbuch
- git switch -c test/simulation-v3 fix/basis-simulation-v2
- docs/simulation/v3/drehbuch_blockA_tag1.md mit dem Abschnitt DREHBUCH (unverändert).

SCHRITT 2 – Listen-Agent (Subagent)
- Belegungsmodell Mo 07.12.–Mi 09.12.2026 als docs/simulation/v3/belegung.json:
  - Tag 1 Mo (ruhig): 87 Zimmer belegt in der Nacht davor, 25 Abreisen, 22 Anreisen, 62 Bleiber.
  - Tag 2 Di (voll): ca. 138 belegt; Gruppenanreise 28 Zimmer ab 14:00 (Bus); mehrere Same-Day-Turns.
  - Tag 3 Mi (normal): ca. 123 belegt; Gruppe als Bleiber; Wäschewechsel-Zyklus (alle 3 Nächte) korrekt fortgeschrieben.
- 145 Zimmer laut Zimmerliste der App, Credits/Kategorien aus der App, 501–512 gibt es nicht.
- Tag 1: 3 VIP (davon 1 Suite mit Anreise 15:00 – wird später auf 11:30 vorgezogen, Zimmer ist Tag-1-Abreise), 2 Allergiker-Zimmer, realistische Traces (Kinderbett, Extra-Kissen, Geburtstag, Late-Check-out-Wunsch, Allergie). Gäste: Anrede + Titel + Nachname, gemischte Nationalitäten, keine Altersangaben.
- Fünf PDFs für Tag 1 im Layout der v2-Testlisten (Opera 5) in docs/simulation/v3/tag1/opera/: departures.pdf, arrivals.pdf, forecast.pdf, traces.pdf, inhouse.pdf. Inhouse passt zur Nacht davor.
- Selbstprüfung: Summen je Liste = belegung.json (Tabelle im Bericht).

SCHRITT 3 – Startzustand Preview (FREIGABESTOPP)
- Zeige: Backup-Befehl, was der Reset löscht/anlegt, Ziel „Nacht vor Mo 07.12.2026“ (Zimmerstatus gemäß belegung.json, keine offenen Aufgaben vom Vortag).
- Nach Simons OK: Backup nach backups/ ausführen, dann Reset über vorhandene Skripte.
- Fehlende Testnutzer über die App anlegen (als DM). Test-Passwörter nur in .env.simulation.
- Simulationsuhr: set 2026-12-07T06:55, pause.

SCHRITT 4 – Runner bauen (Subagent) – scripts/simulation/v3/
- runner.ts: liest die Sim-Uhr, führt alle Nicht-Simon-Rollen gemäß DREHBUCH aus. Zugänge aus .env.simulation.
- Housekeeper-Logik: Jede HK holt ihr nächstes Zimmer LIVE aus der App (gleiche Route/Reihenfolge wie ihr Bildschirm), startet es, braucht die Zeit laut ZIMMERZEITEN (±20 %, fester Seed pro Tag), setzt fertig. DND-Zimmer überspringen, später erneut prüfen. Pausen laut Tabelle, Beginn/Ende in der App melden. Lucia vergisst um 13:00 das Pausenende.
- Ereignisse laut DREHBUCH zur Sim-Zeit (FO, Gast, Techniker, Supervisor-Ablehnung).
- Simon-Karten: Uhr pausieren, Karte ins Terminal, weiter erst nach w. Befehle p, w, F, R1–R3, I, ?. Eingaben mit Sim-Zeit in docs/simulation/v3/tag1/simon-feedback.md.
- Protokoll: jede Aktion mit Sim-Zeit, Rolle, Route, HTTP-Status in docs/simulation/v3/tag1/protokoll.md (keine Gastnamen, nur Zimmernummern). Fehlerstatus, fehlende Meldung, Abweichung = Befund-Kandidat in befunde-roh.md.
- Messwerte laut DREHBUCH in messwerte.md.
- Startbefehl: npm run sim:tag -- 1 (in package.json nur als neues Skript ergänzen).

SCHRITT 5 – Trockenlauf
- Runner mit --trocken gegen Preview, Faktor 20, OHNE Simon-Karten (Plan automatisch aus Vorschlag übernehmen), nur 09:00–11:00 Sim-Zeit.
- Danach Startzustand erneut herstellen (Schritt 3 ohne neues Backup, mit Simons OK). Uhr auf 2026-12-07T06:55, pause.

ABSCHLUSS
- Bericht für Simon max. 20 Zeilen: Blocker, Trockenlauf-Ergebnis, erste Befund-Kandidaten, Startbefehl für Tag 1.
- Commit auf test/simulation-v3: docs/simulation/v3/, scripts/simulation/v3/, .env.simulation.example, .gitignore, package.json (nur neues Skript). NICHT: .env.simulation, backups/. Nicht pushen.

======== DREHBUCH → docs/simulation/v3/drehbuch_blockA_tag1.md ========
```

## Abnahme-Checkliste (Simon)
- [ ] Schritt-0-Bericht: Inhouse-Import, Minuten je Credit, Testnutzer
- [ ] 2 Werte in `.env.simulation` eingetragen (nicht im Chat geteilt) – entfällt: Schnell-Login auf Preview
- [ ] Listen-Summen stimmen (Tabelle)
- [ ] Backup liegt in `backups/`, bevor der Reset lief
- [ ] Trockenlauf ohne Abbruch, Uhr steht auf Mo 07.12. 06:55, pausiert
- [ ] `git status`: `.env.simulation` und `backups/` erscheinen nicht
