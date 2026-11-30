# Prompt F10 – Eskalation & verwaiste Zimmer – v1 (30.11.2026)

Aus Simulation v3, Block A Tag 1. Befunde: V3-A1-01 (kritisch), 02, 03, 06, 09 + Prüfung Fairness/Kapazität.
Reihenfolge: **F10 → F11 → F12**, danach Simulation pausiert und Trennung T1–T5 (`Plan_Trennung_Frontend_Backend_v1.md`).

Start im Terminal (Ordner `~/Documents/Return-to-elite`, Datei vorher nach `docs/simulation/v3/folgeprompts/` legen):
`Lies docs/simulation/v3/folgeprompts/Prompt_F10_Eskalation_Verwaiste_Zimmer_v1.md vollständig und arbeite ihn ab. Beginne mit Schritt 0.`

```
Rolle: Du behebst Befunde aus StayClean-Simulation v3, Tag 1 – Paket F10 „Eskalation & verwaiste Zimmer“. Grundlage: docs/simulation/v3/tag1/befunde.md und protokoll.md auf Branch test/simulation-v3 (mit git show origin/test/simulation-v3:<Pfad> lesen, Branch nicht wechseln).

Ziel: Nichts, was liegen bleibt, darf still verschwinden. Wer zuständig ist, wird wiederholt erinnert; Anreise-Probleme erreichen den Duty Manager.

SCHRITT 0 – Recherche (keine Änderung, Bericht max. 40 Zeilen, dann STOPP)
1. git fetch. Stand fix/basis-simulation-v2 (Commit) und ob Preview diesen Commit fährt.
2. Code-Belege aus befunde.md für V3-A1-01, 02, 03, 06, 09 noch aktuell? Je Befund Datei:Zeile.
3. Fairness: Warum lag die Credit-Spanne der Vollzeitkräfte bei 6,25 statt ±1,5 (Werte in protokoll.md um 09:00)? src/lib/autoplan (u. a. cost.ts, Gewichte) prüfen. Ursache in 3 Sätzen.
4. Kapazität: Warum ließ der Vorschlag mit 7 HK ca. 14 Zimmer offen (Zimmer-Ziel je Kraft vs. Minuten-Kapazität)? Wo wird das Ziel berechnet (Datei:Zeile)?
5. Persönliches Schichtende: Vorschlag für eine ADDITIVE Migration (Feld am User als Standard und/oder am Tagesteam für den Tag) und welche Stellen es nutzen müssen (Planung, BEHIND_PLAN, Erinnerungen).
6. Nutzt alle betroffene Zeitlogik clock.now() (Simulationsuhr S0)?
Je Punkt Vorschlag in 1–2 Sätzen. STOPP, warte auf OK.

UMSETZUNG (nach OK, Branch feature/f10-eskalation von fix/basis-simulation-v2)
1. V3-A1-01 Anreise-Eskalation: „Anreise gefährdet“ wiederholt melden (Intervall als Einstellung, Standard 15 Min), solange das Zimmer nicht freigegeben ist. Ab Erreichen der ETA zusätzlich an den Duty Manager als dringend: „Anreise überfällig: Zimmer X · ETA hh:mm · Etage n · Supervisor …“. VIP-Anreise: schon bei „gefährdet“ auch an den DM. Erledigt sich automatisch bei Freigabe.
2. V3-A1-09 Freigabe-Rückstau je Etage und zuständigem Supervisor statt hausweit. Ist ein Anreise-Zimmer dabei, geht die Meldung auch an den DM.
3. V3-A1-02 Krankmeldung: offene Zimmer der Kraft als „verwaist“ kennzeichnen (sichtbar für Supervisor und DM, im Zimmerfenster und in Listen). Erinnerung alle 30 Min (Einstellung) an Supervisor, bis alle umverteilt sind. KEINE automatische Umverteilung (Entscheidung L1: Supervisor entscheidet).
4. V3-A1-03 Persönliches Schichtende – FREIGABESTOPP vor der Migration (zeigen, auf OK warten, Backup Preview vorher):
   - Planung rechnet die Kapazität je Kraft bis zu ihrem persönlichen Ende (Azubi/Teilzeit).
   - 30 Min vor Schichtende: offene Zimmer der Kraft an Supervisor melden.
   - Bei Schichtende: offene Zimmer werden „verwaist“ wie in Punkt 3.
5. V3-A1-06 Gast-„Bitte nicht stören“ endet nach dem gewählten Fenster (z. B. 2 Stunden): Wunsch automatisch schließen, Zimmer wieder bearbeitbar, kurze Meldung an zuständige HK und Supervisor.
6. Fairness und Kapazität (Schritt 0, Punkte 3 und 4): nur beheben, wenn die Ursache eindeutig und die Änderung klein ist. Sonst Vorschlag im Bericht, nicht raten. Kernregeln: Vollzeit gleich ±1,5 Credits; Level 1 bekommt nie VIP, Suiten, Allergiker, viele Traces; das System schlägt vor, der Supervisor entscheidet.

RANDBEDINGUNGEN
- Alle Zeitlogik über clock.now(). Keine Gastnamen in Meldungen und Logs (nur Zimmernummern).
- Migrationen nur additiv, nie db push. main, design/glass, Produktion nie anfassen. Kein Force-Push.
- Meldungen deutsch über die Übersetzung, mit Pop-up und Ton nach bestehender Logik (O1).
- Kein Umbau von Bildschirmen – nur nötige Anzeigen („verwaist“-Kennzeichen) im bestehenden Design. Lagebild/Startseite kommt in F12.

ABSCHLUSS
- Tests: wiederholte Anreise-Meldung bis Freigabe; DM erhält „überfällig“ ab ETA; Rückstau je Etage; Krankmeldung → verwaist + Erinnerung; Schichtende → verwaist; Gast-DND läuft ab; Zeit über Simulationsuhr. npm test + npm run build grün.
- CLAUDE.md max. 5 Zeilen ergänzen.
- Bericht für Simon max. 20 Zeilen, einfache Sprache, mit iPad-/Laptop-Prüfliste. Fairness-/Kapazitäts-Ursache klar benennen.
- Nach Simons OK: in fix/basis-simulation-v2 mergen (--no-ff). Nicht pushen ohne Rückfrage (Push = Preview-Deployment).
```

## Abnahme-Checkliste (Simon)
- [ ] Schritt 0: Ursache der Credit-Spanne 6,25 verstanden
- [ ] Migration nur additiv, Backup vorher
- [ ] DM bekommt „Anreise überfällig“ ab ETA (auf Preview mit Sim-Uhr testen)
- [ ] Krankgemeldete Kraft: Zimmer als „verwaist“ sichtbar
