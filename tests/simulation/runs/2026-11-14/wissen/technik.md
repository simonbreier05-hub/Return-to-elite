# Wissen technik
- Hausmann: `open /` -> /houseman. Formular „Wiederkehrende Aufgaben“ am Listenende: fill Zimmer, fill Text, tap Anlegen (Tage Vorbelegung 2).
- Aufgabe antippen -> Fenster -> „Erledigt“ (kein Bestätigungsdialog). API: `api PATCH /api/traces/<id> {"status":"DONE"}`.
- `api GET /api/lists/houseman --speichern <Datei>` liefert Items inkl. eta, id (Oberfläche zeigt eta nicht).
- Technik: /engineering, Menü Aufträge/Zimmer/Nachrichten.
- Technik: Auftrag antippen -> Fenster: Foto (Vergrößern), „Außer Betrieb bis“ (datetime-local füllen) + `tap2` „Zimmer außer Betrieb setzen“; Hauptknopf Bestätigen (ACK) -> Arbeit starten -> Als erledigt markieren -> Dialog (Notiz optional, `tap` Bestätigen). Zimmer wird NICHT automatisch wieder in Betrieb. Zimmerfenster: Suche (Lupe `tap 0`, `fill 1 <Nr>`, Treffer antippen). Kein Mangel-Melden-Knopf gefunden.
- Hausmann: Pausieren -> Gründe; Fortsetzen; Notiz/Nachricht; wiederkehrende Aufgabe erledigen = PATCH /api/roomtasks/<id>.
- `tap2 <nr>` für Zwei-Tipp-Knöpfe. Escape schließt Foto-Vollbild zuerst, dann Fenster.
- Tag 2 08:00: Liste hat 28 Traces (Soll 30), 304 nicht drin. Antippen -> look: Erledigt ist letzter Knopf im Fenster. Mehrere per api PATCH /api/traces/<id> {"status":"DONE"}.
- Tag 2 11:00: Hausmann-Liste: ETA-Sortierung, danach Zimmernummer; Kachel "Nach Abreise" bleibt 0. Techniker-Start /engineering zeigt nur gestrige Aufträge (Zi. 402), keine Opera-Technik-Traces.

## Feedback Tag 2 (Vormittag) - Hausmann
- Liste nach Uhrzeit ist gut; mir fehlen 2 von 30 Aufgaben, und "nach Abreise" ist nicht gekennzeichnet (ich könnte in ein belegtes Zimmer gehen).
- Wunsch: Kennzeichen "Gast noch im Zimmer" bei Twin-Rückbau; Mehrfach-Erledigt.

## Feedback Tag 2 (Vormittag) - Techniker
- Opera-Technik-Traces (z. B. Minibar) fehlen komplett; die Liste zeigt nur Altes. Wunsch: heutige Technik-Traces in der Auftragsliste.

## Feedback Tag 2 (ganzer Tag) - Hausmann
- Liste nach Uhrzeit gut, Erledigt per Tipp schnell (Fenster, letzter Knopf); alle 28 am Ende erledigt.
- Ärger: 28 statt 30 Aufgaben, "Nach Abreise" bleibt 0, Twin-Rückbau war in ein belegtes Zimmer erledigbar ohne Warnung; keine Meldung zu vorzeitigen Abreisen.
- Wunsch: Kennzeichen "Gast noch im Zimmer"; Mehrfach-Erledigt.

## Feedback Tag 2 (ganzer Tag) - Techniker
- Auftrag 311: Foto sichtbar, Ablauf Bestätigen > Arbeit starten > Erledigt klar.
- Ärger: Opera-Technik-Traces fehlen; Erledigen geht ohne Notiz (Dialog "optional"); "Außer Betrieb" ohne Grundfeld; nach Erledigt bleibt Zimmer außer Betrieb bis 16:00, kein Wiedereinsetzen-Knopf.
- Wunsch: Notiz Pflicht oder Rückfrage; Zimmer nach Erledigt automatisch/auf Knopf wieder in Betrieb; Grund-Feld bei OOO.
- Angst: Zimmer bleibt vergessen gesperrt, VIP-Zimmer fehlt im Verkauf.
- Tag 3: Hausmann-Liste = Traces mit Datum heute; Traces mit Datum 17.11 (Gast schon im Haus) fehlen (7 von 30). Soll-Abgleich: opera/tag-3/traces_18-11-26.json (dept HM, resolved false) gegen api GET /api/lists/houseman --speichern. RoomTasks: api GET /api/roomtasks --speichern <Datei> (grosse Antwort).

## Feedback Tag 3 (Vormittag) - Hausmann
- Liste 24 statt 30: 7 Traces mit gestrigem Datum fehlen (208, 224, 226, 229x2, 237, 523) ohne Hinweis; nur "Wiederkehrend" anlegbar, keine Einmal-Aufgabe (229 Babybett musste auf 30 Tage). Wunsch: Einmal-Aufgabe + Meldung bei nachgetragenen Aufgaben.
- Allergiker-Zimmer 219: keine Ausstattungs-Aufgabe. 17 Aufgaben bis 11:00 erledigt (per Aufruf).
## Feedback Tag 3 (Vormittag) - Techniker
- inbox leer, Liste nur 3 erledigte Auftraege von gestern; keine Opera-Technik-Traces (3 Soll). 13:00 Gast-Mangel 322 steht an.

## Feedback Tag 3 - Technik/Hausmann
- Gast-Mangel mit Foto kam sofort, Foto im Fenster sichtbar: gut. Außer Betrieb mit Datum in 3 Schritten, aber belegtes Zimmer ohne Rückfrage/Warnung.
- Ärger: "Bestaetigen" (Annehmen) und "Als erledigt markieren" sind zwei ähnliche Knöpfe; Erledigt geht ohne Notiz ("optional"); nach Erledigt bleibt Zimmer 322 außer Betrieb bis 17:00, nichts setzt es zurück, Auftrag und Zimmerstatus widersprechen sich.
- Hausmann: Traces vom Vortag (7) fehlen, Einmal-Aufgabe nur als Wiederkehrend (Altlast); nichts für Allergiker-Zimmer. Erledigen per api schnell.
- Wunsch: Erledigt = Notiz Pflicht und Frage "Zimmer wieder in Betrieb?"; Einmal-Aufgabe für Hausmann; Technik kann Mangel melden.
- Angst: Zimmer bleibt versehentlich gesperrt, Gast sitzt im defekten Zimmer ohne Info.

## Feedback Tag 4 - Hausmann / Techniker
- Hausmann: Liste klar, 1 Tipp "Erledigt" reicht, aber tap2 schaltet zurück auf offen (Toggle). 304 "Blumen wechseln" steht als Rest von gestern drin, ohne Datum.
- Techniker: Mangel 320 mit Foto sofort sichtbar; ich setze belegte Zimmer nicht außer Betrieb (Knopf war diesmal gesperrt); "Bestätigen" = Annehmen+Start in einem Tipp.
- Wunsch: Datum/Fälligkeit an Aufgaben; Rückfrage vor Erledigt-Toggle; Hinweis an FO "Reparatur erst nach Abreise".
- Angst: belegtes Zimmer außer Betrieb mit Gast darin; Erledigt ohne Notiz.
- Tag 5: Hausmann-Liste 25 (18 Traces); 304 „Blumen wechseln“ heute neu + offener Rest vom 18.11. DONE per api PATCH /api/traces/<id> geht, Kachel zieht per reload nach.

## Gesamt-Feedback Woche - Hausmann (Hans Bauer)
- Note 3: Liste nach Uhrzeit ist gut, Erledigt in einem Tipp.
- Wünsche: (1) Einmal-Aufgabe mit Datum statt nur wiederkehrend, Reste von Vortagen kenntlich; (2) Mehrfach-Erledigt; (3) Kennzeichen „Gast noch im Zimmer“ (Nach Abreise bleibt 0).
- Angst: Twin-Rückbau in belegtem Zimmer; Aufgaben, die fehlen (Vortags-Traces).
- Gut: automatisch erzeugte wiederkehrende Aufgaben (304), Kachel Erledigt/Offen.

## Gesamt-Feedback Woche - Techniker (Erik Weber)
- Note 3: Gast-Mangel samt Foto kommt sofort, Ablauf Bestätigen > Start > Erledigt klar; Erledigt-Dialog fragt nun nach.
- Wünsche: (1) Notiz beim Erledigen Pflicht; (2) „Zimmer wieder in Betrieb?“-Frage nach Erledigt und Grundfeld bei Außer Betrieb; (3) eigene Mängel melden und Opera-Technik-Traces in der Liste.
- Angst: Zimmer bleibt vergessen gesperrt; Gast sitzt im defekten Zimmer ohne Info.
- Gut: Foto sichtbar, Notizen am Auftrag für alle Beteiligten.

## Feedback Tag 5 - Hausmann / Techniker
- Hausmann: Liste klar nach Zeit; 304 Blumen weiter doppelt; keine Aufgabe zum Zimmerwechsel (Gepäck); offene Aufgaben ohne Übernacht-Hinweis.
- Techniker: Zimmer sperren geht schnell, aber belegtes 320 ohne Rückfrage, FO erfährt nichts; Erledigt ohne Notiz; 320 blieb nach Ablauf 16:00 gesperrt; Mangel selbst melden nicht möglich.
- Wunsch: Pflichtnotiz, Rückfrage bei belegtem Zimmer, automatisch/auf Knopf wieder in Betrieb, Meldung an FO. Angst: Gast im gesperrten Zimmer.

## Gesamt-Feedback Woche - Hausmann (Hans Bauer)
- Gern: Liste nach Uhrzeit, Erledigt in einem Tipp, automatische wiederkehrende Aufgaben.
- Ärger: Vortags-Traces fehlten (Tag 3), 304 doppelt, Rest ohne Datum, Twin-Rückbau in belegtem Zimmer möglich.
- Zeit gespart: Erledigt per Tipp; Kachel Offen/Erledigt.
- Wünsche: Einmal-Aufgabe mit Datum; Mehrfach-Erledigt; „Gast noch im Zimmer“; Aufgabe bei Zimmerwechsel.
- Angst: falsches/belegtes Zimmer betreten; fehlende Aufgaben.

## Gesamt-Feedback Woche - Techniker (Erik Weber)
- Gern: Gast-Mangel mit Foto sofort sichtbar, Ablauf klar, Notizen am Auftrag.
- Ärger: Erledigt ohne Notiz; Zimmer bleiben gesperrt (322, 320, 424/517), kein Wiedereinsetzen; kein Grundfeld; belegtes Zimmer sperrbar; kein eigener Mangel melden; Supervisor-Mangel kam nie an.
- Wünsche: Notiz Pflicht; Frage „wieder in Betrieb?“; Sperrgrund; Mangel melden; Opera-Technik-Traces.
- Angst: vergessene Sperren, Gast im defekten Zimmer.
