# Wissen hk-gruppe-3
- `open /` -> /attendant. Liste: `look`, Zimmerzeile antippen (Nummer per `look --suche <Zimmer>`), Fenster: "Reinigung starten" (POST /api/rooms/<id>/status IN_PROGRESS), danach "Als rein markieren · zur Prüfung", "Pausieren", "Blockiert…", "Mangel…".
- Nach `key Escape` Nummern neu per look ermitteln (Nummern ändern sich).
- Pop-ups kommen mit `inbox`. Tag 1 08:02: Joanna 429/436 vom Supervisor entfernt.
- Tag 1 Elena 13 Zimmer (109 zuerst gestartet), Joanna 15 nach Entfernung (418 gestartet). DND 114 bei Elena, Rush 130 Elena (11:00), 118 -> ?

## Ergänzung Tag 1 (Mittag, für Ablösung)
- Schritt-Helfer (bash): `step(){ p=$1; r=$2; a=$3; n=$(U $p look --suche $r | grep -o '^\[[0-9]*\]'|head -1|tr -d '[]'); U $p tap $n; U $p tap "$a"; U $p key Escape; }` mit U="node scripts/simulation/ui.mjs"; a = "Reinigung starten" | "Als rein markieren" | "Pausieren" (dann Grund-Knopf z. B. "Gast im Zimmer") | "Fortsetzen".
- Vor Antippen immer neu `look --suche <Zimmer>`; Kopfzeile zeigt alte Uhrzeit bis `reload`.
- Liste: JETZT DRAN (läuft), ALS NÄCHSTES (Route), FERTIG. Reihenfolge: ausgecheckte Turns vor Bleibern, Abreisen am Ende. `Meine Zeiten` = Knopf unten in Liste (Nr. per look --suche).
- Kein Zurück/Rückgängig im Zimmerfenster. DND-Zimmer (114 Elena): Starten gesperrt, keine „Karte gehängt“-Bestätigung.
- Stand 12:04 Tag 1: Elena fertig 109,110,116,133,132,130,424 (+läuft 425), offen u. a. 114 (DND), 428, 134, 433, 434. Joanna fertig 418,419,422,426,432,412,417 (435 läuft), 414 pausiert „Gast im Zimmer“ (läuft seit 11:01 irrtümlich), offen 437,515,532,401,415,416.
- Rush 130 nie als Meldung angekommen (bis 11:02). Late Check-out 414 nirgends sichtbar.

## Ergänzung Tag 1 Nachmittag
- Joanna: 414 steht nach Meldung „Gast ausgecheckt 13:04“ vorn, startbar. Elena: 114 nach „DND beendet 13:00“ startbar; 9 erledigt. Sena (Aushilfe) 319 Nacharbeit mit Grund oben. Stand 14:14: Joanna 9 erledigt/6 offen, Elena 9 erledigt.
