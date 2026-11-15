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
