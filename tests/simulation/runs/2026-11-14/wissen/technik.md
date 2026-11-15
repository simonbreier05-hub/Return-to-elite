# Wissen technik
- Hausmann: `open /` -> /houseman. Formular „Wiederkehrende Aufgaben“ am Listenende: fill Zimmer, fill Text, tap Anlegen (Tage Vorbelegung 2).
- Aufgabe antippen -> Fenster -> „Erledigt“ (kein Bestätigungsdialog). API: `api PATCH /api/traces/<id> {"status":"DONE"}`.
- `api GET /api/lists/houseman --speichern <Datei>` liefert Items inkl. eta, id (Oberfläche zeigt eta nicht).
- Technik: /engineering, Menü Aufträge/Zimmer/Nachrichten.
- Technik: Auftrag antippen -> Fenster: Foto (Vergrößern), „Außer Betrieb bis“ (datetime-local füllen) + `tap2` „Zimmer außer Betrieb setzen“; Hauptknopf Bestätigen (ACK) -> Arbeit starten -> Als erledigt markieren -> Dialog (Notiz optional, `tap` Bestätigen). Zimmer wird NICHT automatisch wieder in Betrieb. Zimmerfenster: Suche (Lupe `tap 0`, `fill 1 <Nr>`, Treffer antippen). Kein Mangel-Melden-Knopf gefunden.
- Hausmann: Pausieren -> Gründe; Fortsetzen; Notiz/Nachricht; wiederkehrende Aufgabe erledigen = PATCH /api/roomtasks/<id>.
- `tap2 <nr>` für Zwei-Tipp-Knöpfe. Escape schließt Foto-Vollbild zuerst, dann Fenster.
