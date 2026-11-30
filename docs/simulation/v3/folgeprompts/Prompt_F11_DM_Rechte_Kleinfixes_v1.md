# Prompt F11 – DM-Handlungsrechte & Kleinfixes – v1 (30.11.2026)

Aus Simulation v3, Block A Tag 1. Befunde: V3-A1-04, 10, 12, 13, 14, 15 + Teamsicht (Simon 09:44, 16:30). Läuft nach F10.

Start: `Lies docs/simulation/v3/folgeprompts/Prompt_F11_DM_Rechte_Kleinfixes_v1.md vollständig und arbeite ihn ab. Beginne mit Schritt 0.`

```
Rolle: Du behebst Befunde aus StayClean-Simulation v3, Tag 1 – Paket F11 „DM-Handlungsrechte & Kleinfixes“. Grundlage: docs/simulation/v3/tag1/befunde.md (git show origin/test/simulation-v3:<Pfad>).

Ziel: Der Duty Manager kann selbst handeln, statt über FO oder Supervisor zu gehen.
ANNAHME (von Simon zu bestätigen): Der DM darf alles, was Front Office und Supervisor bei Anreisen und Zuteilung dürfen.

SCHRITT 0 – Recherche (keine Änderung, Bericht max. 30 Zeilen, dann STOPP)
1. F10 in fix/basis-simulation-v2 gemergt? Sonst STOPP.
2. Belege aus befunde.md für 04, 10, 12, 13, 14, 15 noch aktuell (Datei:Zeile)?
3. Team-Sicht DM: Warum war die Azubi-Kraft (App-Name Joanna Kowalska) für den DM nicht sichtbar, und warum wurde Sena Demir (frei) als „im Dienst“ geführt, ohne Etage? Code der Team-Auswahl (/api/planung/team) und der DM-Teamliste prüfen.
4. Welche Kräfte kann der DM im Planungsschritt wählen (nur aktive oder alle)?
STOPP, warte auf OK.

UMSETZUNG (Branch feature/f11-dm-rechte von fix/basis-simulation-v2)
1. V3-A1-04 Anreise bearbeiten als DM: den vorhandenen FO-Anreise-Editor (FrontOfficeHub) wiederverwenden, erreichbar aus dem Zimmerfenster und einer Anreisen-Liste beim DM. ETA, früher Check-in, „sofort nötig“, VIP setzbar. Zimmerkarte zeigt sofort die neue ETA. Server-Rechte nur so weit nötig anpassen.
2. V3-A1-10 Personal: Supervisor-Knopf „Zusätzliches Personal anfordern“ an den vorhandenen POST /api/notifications anbinden (Meldung an DM). DM: „Kraft für heute hinzufügen“ – aus ALLEN Kräften wählen (auch nicht vorab aktive), wird ins Tagesteam aufgenommen und kann Zimmer bekommen. Gleiche Auswahl auch im Planungsschritt.
3. Team-Sicht (Schritt 0, Punkt 3): DM sieht alle Kräfte des Tages inkl. Teilzeit/Azubi mit Rolle, Etage, Schichtende. Kraft „im Dienst ohne Etage“ wird als Hinweis angezeigt. Frei gemeldete Kräfte erscheinen nicht als im Dienst.
4. V3-A1-12 Live-Board als eigener Eintrag in der DM-Seitenleiste.
5. V3-A1-13 Etagen-Schritt der Planung: Hinweis „Erst Person antippen, dann Etagen“ schon vor der Auswahl sichtbar; besser: Etage antippen ohne Person öffnet die Auswahl der Person.
6. V3-A1-14 Plan-Hinweis „hat X Zimmer, Ziel …“ aus derselben Quelle wie die angezeigte Zuteilung.
7. V3-A1-15 Etage 5: Konstante auf die offizielle Zimmerliste (18 Zimmer, 501–512 gibt es nicht), Etage 5 als bestätigt, Banner auf der DM-Startseite entfernen.

RANDBEDINGUNGEN
- Im bestehenden Glass-Design, keine Neugestaltung von Bildschirmen (Design-Durchgang kommt später gesondert).
- Rechte nur erweitern, wo hier genannt. Jede Rechteänderung im Bericht auflisten. Tests für 403/200 je Rolle.
- Keine Gastnamen in Logs. Migration nur additiv (falls überhaupt nötig, FREIGABESTOPP).
- main, design/glass, Produktion nie anfassen. Kein Force-Push.

ABSCHLUSS
- Tests: DM ändert ETA → Zimmerkarte zeigt neue ETA; Supervisor fordert Personal an → DM-Meldung; DM fügt Kraft hinzu; Etage-5-Abgleich 18 Zimmer. npm test + npm run build grün.
- CLAUDE.md max. 5 Zeilen. Bericht max. 20 Zeilen mit Prüfliste.
- Nach Simons OK: in fix/basis-simulation-v2 mergen (--no-ff). Nicht pushen ohne Rückfrage.
```

## Abnahme-Checkliste (Simon)
- [ ] Annahme „DM darf alles wie FO/Supervisor“ passt
- [ ] VIP-ETA als DM ändern → Zimmerkarte zeigt neue Zeit
- [ ] Azubi und Teilzeit in der DM-Teamliste sichtbar
- [ ] Live-Board in der Seitenleiste
