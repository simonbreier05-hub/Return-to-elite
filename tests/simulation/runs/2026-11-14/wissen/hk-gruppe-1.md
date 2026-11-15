# Wissen hk-gruppe-1 (maria, petra, fatima) — für Ablösung
Aufruf: `node scripts/simulation/ui.mjs <person> <befehl>`. Immer VOR jedem tap `look` — Indizes ändern sich nach jedem Statuswechsel und je nach Fenster.
- Startseite: `open /attendant` (oder `open /`). Hängt ein Fenster/Pop-up: `key Escape`, dann `open /attendant`.
- Zimmer öffnen: in `look` den Knopf „<Nr> <Gast> <Art> DE" antippen -> Zimmerfenster (Sheet). Indizes: im Zimmerfenster ist [0] „Schließen".
- STARTEN: Zimmerfenster, Knopf „Reinigung starten" (meist Index 7) -> POST /api/rooms/<id>/status {IN_PROGRESS}.
- FERTIG: Zimmerfenster, Knopf „Als rein markieren · zur Prüfung" (letzter Knopf, Index 8 oder 9, bei laufendem Zimmer mit „Pausieren"/Rückgängig dazwischen: Index 9) -> CLEAN. Das Fenster bleibt danach offen: `tap 0` schließt es (vorher `look`).
- PAUSIEREN: im Fenster des laufenden Zimmers Knopf „Pausieren" (Index 1); danach „Fortsetzen".
- SCHLIESSEN: Knopf „Schließen" (Index 0 im Fenster); Meldungsliste hat „Alle gelesen"[0], „Schließen"[1].
- Hauptbild: „Zimmer suchen…" (erst tippen, dann `fill 1 <Text>`, Treffer antippen), „Reihenfolge ändern" (nicht antippen: Sortiermodus, wieder mit „Reihenfolge fertig" zu), Filter Alle/Turn/Abreise/Bleiber/VIP, Fuß: Übersicht/Nachrichten/Grundriss.
- Liste: „JETZT DRAN" = laufendes Zimmer, „ALS NÄCHSTES" = Reihenfolge der App (immer das oberste nehmen). Rush = Blitz-Symbol, Wäsche = Hemd-Symbol, ausgecheckt nur per Meldung (keine Zeilenmarkierung).
- Ablehnung/Nacharbeit: Zimmer steht oben bei JETZT DRAN, Status „Nachbessern", Grund im Fenster „Nacharbeit: …"; erst „Reinigung starten", dann wieder „Als rein markieren".
- Suche zeigt fremde Zimmer ohne Gastnamen (ok).
- Stand 11:15 Tag 1: maria 21 Zimmer (5 fertig, 234 läuft), petra 19 (4 fertig, 235 läuft), fatima nur 125 (fertig), krank seit 09:00, arbeitet nicht mehr. 204 (Fatima) noch „nicht zugewiesen".
- Offene Befunde: 136 vor 10:01 ohne „ab 13:00"; B2 Laufzeit/Startzeit fehlt; Rush-Meldung nur „Priorität geändert"; P5 3 Etagen bei petra/fatima.

## Ergänzung Tag 1 Nachmittag (14:10)
- Chat lesen: Fußleiste „Nachrichten“ > erstes Mal Datenschutz-Fenster „Verstanden“ > Kanal „# Housekeeping“ antippen. Antworten: `fill <Feld> Text`, `tap "Senden"`. Lesebestätigung erscheint unter eigener Nachricht („Gelesen von N von 13“).
- Offline: `offline an` -> Banner „Keine Verbindung · N Aktionen warten“; `offline aus` holt alles automatisch nach (kein reload nötig).
- Stand 14:14: maria 8 erledigt/13 offen, petra 8/11, fatima 1/1 fertig (krank, nichts Neues).

## Tag 2 08:00
- Alle 3 Fenster-Tipps: `look --suche <Zimmer>` -> Nummer; Fenster zeigt Hinweise (VIP, Anreise), Priorität-Begründung ("+40 VIP guest arriving"), Gästeanfragen. Starten = "Reinigung starten".
- Meldungen von gestern bleiben in der Glocke. Liste sortiert Gastwunsch "ab 13:00" erst nach `reload` ans Ende.
- Tag 2 Trick: Parallel (je Person Hintergrundjob `&`) geht schneller; Hilfsfunktion `first()` = erste Zimmerzeile (JETZT DRAN) -> tap -> "Als rein markieren"/"Reinigung starten" -> Escape. Gesperrtes DND-Zimmer (110) davor ausschließen.
- Zweites Zimmer starten bei laufendem geht ohne Warnung.
- Reihenfolge ändern: nur innerhalb Etage ziehen, kein Drag per Werkzeug.

## Feedback Tag 2 (Vormittag)
- Meine Liste ist voll (maria 19, petra 19 Zimmer, drei Etagen): zu viel, aber Reihenfolge ist klar.
- Größter Ärger: alte Meldungen von gestern in der Glocke, ohne Datum; ich weiß nicht, was heute neu ist.
- Zeit gespart: Start/Fertig in zwei Tipps, Zimmer „ab 13 Uhr“ ganz hinten.
- Wunsch: Hinweis „gleiche Kraft wie gestern“ bei Bleibern (101/104/131/135); Datum an jeder Meldung.
- Angst: Altlasten (Zimmerwechsel-Text bei neuem Gast) führen zu Fehlern mit Gästen.

## Feedback Tag 2
- Würde ich gern damit arbeiten? Ja bei normalen Tagen; am Spitzentag mit 19 Zimmern und 3 Etagen (maria, petra) ist die Liste zu lang, aber Reihenfolge und Zwei-Tipp-Fertigmelden sind klar.
- Größter Ärger: WLAN-Abbruch 14:00 — die Notiz an das Zimmer ging still verloren, Fertig/Start wurden dagegen nachgeholt. Dazu Altlasten von gestern in der Glocke ohne Datum und die Wäschewagen-Nachricht ohne Pop-up.
- Zeit gespart: Start/Fertig in zwei Tipps, „Reinigung ab 13:00“ ganz hinten, Banner „Aktionen warten“.
- Wunsch: Notiz offline mit in die Warteliste. Wunsch: Pop-up für Chat-Nachricht von der Leitung bei allen. Wunsch: Hinweis „gleiche Kraft wie gestern“ bei Bleibern.
- Angst: Notiz weg, ohne dass ich es merke; Fehler bei Gästen durch alte Notizen.
