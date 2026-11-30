# Prompt F12 – DM-Lagebild – v1 (30.11.2026)

Aus Simulation v3, Block A Tag 1. Befunde: V3-A1-05, 07, 08, 11 + Simons Hauptkritik „als DM nicht ins Geschehen eingebunden“ (Überblick-Note 5). Läuft nach F10 und F11.

Start: `Lies docs/simulation/v3/folgeprompts/Prompt_F12_DM_Lagebild_v1.md vollständig und arbeite ihn ab. Beginne mit Schritt 0.`

```
Rolle: Du behebst Befunde aus StayClean-Simulation v3, Tag 1 – Paket F12 „DM-Lagebild“. Grundlage: docs/simulation/v3/tag1/befunde.md und simon-feedback.md (git show origin/test/simulation-v3:<Pfad>).

Ziel: Der Duty Manager sieht jederzeit, wer arbeitet, was frei ist und was hängt – und wird bei Problemen aktiv geholt.

SCHRITT 0 – Recherche (keine Änderung, Bericht max. 30 Zeilen, dann STOPP)
1. F10 und F11 gemergt? Sonst STOPP.
2. Belege aus befunde.md für 05, 07, 08, 11 noch aktuell?
3. Welche Live-Ereignisse (Socket) abonniert die DM-Ansicht heute, welche fehlen?
4. Aufbau DM-Startseite und Live-Board („Team heute“): welche Bausteine gibt es, was lässt sich wiederverwenden?
5. Skizze (Text, max. 15 Zeilen) für den neuen Abschnitt „Braucht Aufmerksamkeit“ auf der DM-Startseite.
STOPP, warte auf OK.

UMSETZUNG (Branch feature/f12-dm-lagebild von fix/basis-simulation-v2)
1. DM-Startseite oben: „Braucht Aufmerksamkeit“ – live, sortiert nach Dringlichkeit:
   überfällige/gefährdete Anreisen (aus F10), verwaiste Zimmer (F10), offene Gastwünsche, überzogene Pausen, Etagen ohne Supervisor, Kräfte im Dienst ohne Etage, Rückstau je Etage. Jeder Eintrag antippbar → öffnet Zimmerfenster bzw. Person. Leer = „Alles im Plan“.
2. V3-A1-05 Gastwünsche: DM abonniert guestrequest:new und notification:new; offene Gastwünsche als Liste mit „Übernehmen“ und „Erledigt“ (Gast sieht den Status).
3. V3-A1-07 DND-Kachel: gleiche Zählung wie beim Supervisor (Personal- UND Gast-DND), live. Bei jedem DND sichtbar, wer ihn gesetzt hat (Gast oder Name der Person) und seit wann.
4. V3-A1-08 Pausen: Pausenstatus je Person in DM- und Team-Ansicht („Pause seit 12:04“). Ab Sollpause (Einstellung, Standard 30 Min) Meldung an Supervisor, ab +15 Min auch an DM.
5. V3-A1-11 Supervisor-Karten im Live-Board „Team heute“ und auf der DM-Startseite: Etagen, letzte Abnahme (Uhrzeit), offene Freigaben, Planverzug. Planverzug-Meldung (BEHIND_PLAN) erscheint zusätzlich in „Braucht Aufmerksamkeit“, nicht nur in der Glocke.
6. Startseite ordnen (Simon 09:00): „Heute auf einen Blick“ über „Fortschritt je Etage“; Kacheln Anreisen, Abreisen, DND usw. darin zusammenfassen.

RANDBEDINGUNGEN
- Im bestehenden Glass-Design; Bausteine wiederverwenden; keine weiteren Bildschirme umbauen (Design-Durchgang kommt nach der Trennung).
- Alles live (Socket), Nachladen bei Wiederverbindung und Rückkehr in die App (bestehende Logik O1).
- Keine Gastnamen in Logs. Zeit über clock.now(). Migration nur additiv (falls nötig, FREIGABESTOPP).
- main, design/glass, Produktion nie anfassen. Kein Force-Push.

ABSCHLUSS
- Tests: Gastwunsch erscheint live beim DM; Gast-DND in DM-Kachel mit „gesetzt von“; Pause > 30 Min → Supervisor-Meldung; überfällige Anreise in „Braucht Aufmerksamkeit“. npm test + npm run build grün.
- CLAUDE.md max. 5 Zeilen. Bericht max. 20 Zeilen mit Prüfliste und Screenshot-Beschreibung der neuen Startseite.
- Nach Simons OK: in fix/basis-simulation-v2 mergen (--no-ff). Danach fragen: „Push auf fix/basis-simulation-v2 löst ein Preview-Deployment aus – jetzt pushen?“
- AM ENDE PRÜFEN (nach Push und Preview-Deployment SUCCESS): Die Abnahme-Checkliste unten Punkt für Punkt auf Preview durchgehen (Simulationsuhr nutzen, Testereignisse über die App-Routen auslösen: Gastwunsch, Gast-DND, Pause > 30 Min, überfällige Anreise). Ergebnis als Tabelle Punkt | ✅/❌ | Beleg. Den letzten Punkt („Ich bin eingebunden“) nicht selbst bewerten, sondern Simon fragen. Erst wenn alle Punkte ✅ sind, F12 als abgeschlossen melden.
```

## Abnahme-Checkliste – am Ende prüfen
- [ ] Schritt-0-Skizze „Braucht Aufmerksamkeit“ passt zu deinem Bild als DM
- [ ] Auf Preview: Gastwunsch, Gast-DND, lange Pause, überfällige Anreise erscheinen live oben
- [ ] Supervisor-Karten zeigen letzte Abnahme
- [ ] Gefühl: „Ich bin eingebunden“ – sonst Rückmeldung für den Design-Durchgang
