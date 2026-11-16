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

## Tag 3 08:00 (Ablösung-Info)
- maria 22 Zimmer (33,75 Credits), petra 15 (16). Start: Zimmer antippen (`tap "<Nr> <Gast> <Art> DE"`), dann `tap "Reinigung starten"`. Hemd-Symbol nur im Screenshot sichtbar (`look` zeigt es nicht): `scroll`, `shot`. Last-Hinweis: nur graue Zeile „über dem üblichen Wert von 10–12/Tag“. Fenster 304: kein Suite-Hinweis.
- Stand 08:03: maria 224 läuft, petra 201 läuft.

## Feedback Tag 3 (Vormittag)
- maria (25 Zimmer, 33,75+ Credits): Ich sehe nur „über dem üblichen Wert von 10–12/Tag“ — nirgends Stunden oder „das schaffst du nicht“. Die Suite 304 (140 min) ist eine Zeile wie jede andere an Platz 14, ohne Suite-Hinweis, ohne Sollzeit; ich musste sie selbst vorziehen.
- petra (Level 1): 15 Zimmer, später 19, ohne zu sehen, was schwer ist. Wunsch: Suite-/Zeit-Marker an der Zeile und „Sollzeit 140 min“ im Fenster. Rush heißt nur „Priorität geändert“.

## Tag 3 12:05
- Pause petra: Fenster laufendes Zimmer „Pausieren“ → „Pause“ (Index 4) → später „Fortsetzen“. Keine Dauer/Endzeit sichtbar. Stand 12:06: maria 5 erledigt/17 offen (312 läuft), petra 10/11 (530 läuft).
- Tag 3 13:00: Hilfsfunktion nicht parallel mit Fertig-Schritt mischen (Gerät überlappt). Glocke: Knopf „N neue Meldungen Öffnen“. Entfernte Zimmer nur als Glocken-Eintrag „Zimmer entfernt“.

## Feedback Tag 3
- Würde ich gern damit arbeiten? An einem Engpass-Tag nein: 23–25 Zimmer, davon 17 Abreisen, und die App sagt nur „über dem üblichen Wert von 10–12/Tag“, nie „schaffst du nicht“.
- Größter Ärger: Suite 304 (140 min) ist eine Zeile wie jede andere, ohne Sollzeit; Zimmer wurden mir um 13:00 weggenommen nur als Glocken-Eintrag, ohne Pop-up.
- Zeit gespart: Zwei-Tipp-Fertig, Reihenfolge der App; Pause am Zimmer in zwei Tipps (petra).
- Wunsch: Restzeit-/Prognosezeile „noch N Zimmer, ca. X Std, Schicht bis 16:30“. Wunsch: Suite-Marker + Sollzeit im Fenster. Wunsch: Pause mit Dauer/Endzeit in der Liste.
- Angst: Zimmer ohne Rücksprache weg, Last unbemerkt zu hoch; Level-1 (petra) mit 21 Zimmern und Suiten ohne Hilfshinweis.

## Tag 4 08:00 (Ablösung-Info)
- Schnellster Weg Wäsche/Green/Last: `api GET /api/lists/housekeeper --speichern <Datei>` (Felder `laundry`, `green`, `kind`, `credits`); Hemd ist nur ein Symbol (kein Text, nicht in `look`). 14 Hemden sichtbar + 132 Green (maria, kein Hemd mehr) = 15. maria 12 (112/310/312 Wäsche), petra 14 (207/217), fatima 9. 08:02 Meldung "N Zimmer wurden dir zugeteilt" = Handzuteilungen ohne Tagesplan (nackte Nummern, 0 Credits).

## Feedback Tag 4
- Würde ich gern damit arbeiten? An einem ruhigen Tag ja: 9-14 Zimmer, Zwei-Tipp-Start/Fertig, Rückgängig 8 Minuten nach Fertig; fühlt sich anders als der Engpass-Tag 3 (23-25 Zimmer) ruhig an.
- Größter Ärger: Hemd-Symbol ohne Text, keine Wäsche-Bestätigung beim Fertigmelden; Altzimmer von gestern als nackte Nummern (fatima 105/109 = Suiten, 0 Credits) und "Zimmer 9" bei "5 Credits" ohne Erklärung.
- Zeit gespart: Reihenfolge der App, Pause am Zimmer in zwei Tipps (Pause, Fortsetzen).
- Wunsch: Text "Bettwäsche + Handtücher wechseln" am Hemd. Wunsch: Altzimmer mit Art/Suite/Sollzeit anzeigen. Wunsch: Rush klar als "Rush" melden.
- Angst: Vergessener Wäschewechsel wird trotzdem als erledigt gebucht; Zimmer ohne Rücksprache ergänzt (Last 5 -> 9).

## Tag 5 08:00 (Ablösung-Info)
- maria 9, petra 8, fatima 4 (alle 4 um 08:04 fertig → „Alles erledigt – danke!“, dann von sup1 5 Zimmer von lucia bekommen). Fleißarbeit per Hilfsskript: `api GET /api/lists/housekeeper --speichern <Datei>` → Ids → `POST /api/rooms/<id>/status {"status":"IN_PROGRESS"|"CLEAN"}`. „Meine Zeiten“ = Knopf unten (Nr. per `look --suche "Meine Zeiten"`), zeigt nur „zu wenig Daten“. 219 hat keine HK.

## Tag 5 13:00 (Ablösung-Info)
- Chat-Antwort: /chat, Kanal tippen, Textfeld per `look | grep textfeld`, `fill`, `tap "Senden"`. Pause: Fenster Laufendes Zimmer „Pause“ → Grund → „Resume“/„Fortsetzen“; ohne Resume kein Fertig-Knopf. Rechte: assign/bulk/Rush/INSPECTED → 403. Suche fremdes Zimmer: `tap 0` (Suche), `fill 1 <Nr>`, Treffer antippen (look-Nr.).

## Feedback Tag 5
- Würde ich gern damit arbeiten? Ja bei 8-9 Zimmern; Start/Fertig in zwei Tipps, Reihenfolge der App, Pause in zwei Tipps und Nacharbeit mit Grund sind schnell.
- Größter Ärger: „Alles erledigt – danke!“ steht auch, wenn ein Zimmer abgelehnt oder außer Betrieb ist (petra 320 trotz offenem Zimmer); 315 (Zimmerwechsel) kam ohne Hinweis zu elena, 219 bei niemandem.
- Zeit gespart: Zwei-Tipp-Fertig, 212/226 „ab 13:00“ automatisch nach hinten und um 13:00 wieder vorn.
- Wunsch: Ausflug mit Uhrzeit im Zimmerfenster. Wunsch: Warnung „Gast noch im Zimmer“ beim Start. Wunsch: Notiz offline in die Warteliste.
- Angst: Zimmer mit Gast starten; fremde Gastnamen/VIP in der Suche; Notiz geht still verloren.

## Gesamt-Feedback Woche (Housekeeper)
- Würde ich gern damit arbeiten? Ja an normalen Tagen (8-14 Zimmer): Zwei-Tipp-Start/Fertig, Reihenfolge der App und Pause am Zimmer sind klar und schnell. An Engpass-Tagen (23-25 Zimmer) nein.
- Ärgernis 1: Die App sagt nie „das schaffst du nicht“ – nur „über dem üblichen Wert“; keine Sollzeit, keine Suite-/Allergiker-Marker, Level 1 sieht schwere Zimmer nirgends.
- Ärgernis 2: Veränderungen ohne Rücksprache und ohne Klartext – Zimmer weg/dazu nur als Glockeneintrag, Rush nur „Priorität geändert“, Zimmerwechsel nur Notiz, nackte Altzimmer ohne Art; Glocke mit Altlasten ohne Datum.
- Ärgernis 3: Krank und Schichtende zeigen nur „Alles erledigt – danke!“, auch bei offenen/abgelehnten Zimmern; kein „Dein Dienst ist beendet“, keine Übergabe.
- Zeit gespart: Zwei-Tipp-Fertig mit Rückgängig, Pause mit Grund, Offline-Warteliste für Start/Fertig, „ab 13:00“ nach hinten.
- Wunsch 1: Restzeit-/Prognosezeile „noch N Zimmer, ca. X Std“ plus Suite-/Allergiker-/Wäsche-Marker mit Text und Sollzeit.
- Wunsch 2: Rush, Zimmerwechsel, Ausflug und Ablehnung als eigene klare Meldung mit Ziel/Uhrzeit und Ton.
- Wunsch 3: Warnung/Sperre beim Start, wenn Gast noch im Zimmer (Vorgast, Wechsel nicht freigegeben, Abreise nicht ausgecheckt).
- Wunsch 4: Notiz offline in die Warteliste; Meldungen mit Datum und „alte schließen“.
- Wunsch 5: Schichtende-Übersicht mit offenen Zimmern und Übergabe; „Dein Dienst ist beendet“ bei Krankmeldung.
- Angst: Zimmer mit Gast betreten, Allergiker/Level 1 allein in Suite, Wäsche vergessen aber gebucht, stille Verluste, fremde Gastnamen.
