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

## Tag 2 08:00
- elena 110 DND: Start gesperrt, Text im Fenster. joanna 429 (Suite, "keine Suiten") bei ihr; Hinweis "Guest requests cleaning after 13:00" im Fenster, aber Zeile ohne "ab 13:00".
- Tag 2: Elena: Reihenfolge ändern zeigt Griffe nur innerhalb Etage; 110 (DND) bleibt vorn, nächstes manuell wählen. Joanna 429 (Suite) bei „keine Suiten“ ohne Warnung.

## Feedback Tag 2 (Vormittag)
- Elena (Teilzeit) hat 14 Zimmer, davon drei VIP-Turns; ich vermisse eine Frist-Anzeige „fertig bis 12:00“ in der Liste.
- Ärger: gesperrtes DND-Zimmer steht immer zuerst; Rush heißt nur „Priorität geändert“.
- Zeit gespart: Anreisezeit im Fenster, klare Farben.
- Wunsch: Anreisezeit in der Zeile; Rush klar benennen; Hinweis, wenn Zimmer meine Einschränkung (keine Suiten) berühren.
- Angst: Zu viele Zimmer als Teilzeit, VIP-Fehler.

## Ergänzung Tag 2 12:05 (Ablösung)
- Pause: im Fenster des LAUFENDEN Zimmers „Pausieren“ -> Grund-Knopf (Gast im Zimmer/Material fehlt/Wartet auf Technik/Pause/Sonstiges/Ohne Grund), POST /api/work/pause {reason:"BREAK"}; „Fortsetzen“ im selben Fenster. Zeile in der Liste zeigt keine Pause.
- DND-Erinnerung 110 kommt 12:00 mit Ton + Pop-up DRINGEND (`inbox`).
- Stand 12:08: elena 9 erledigt (419 läuft, 110 DND offen), joanna 9 erledigt (335 läuft/fortgesetzt).

## Feedback Tag 2
- Würde ich gern damit arbeiten? Ja; Fertigmelden und Pause gehen schnell, aber am Spitzentag zerren Sonderfälle an den Nerven.
- Größter Ärger (am schlimmsten): 523 (VIP, Anreise 11:30) zeigte stundenlang „Vorgast bleibt bis 15:00 - nicht reinigen“ nur im Fenster, Start blieb möglich; nach dem Auschecken stand der alte Hinweis weiter da. Dazu 110 (DND) immer Platz 1 und Rush nur als „Priorität geändert“.
- Zeit gespart: Anreisezeit im Fenster, klare Farben, Pause mit Grund in zwei Tipps.
- Wunsch: Hinweis „nicht reinigen“ in der Listenzeile + Start sperren/warnen. Wunsch: Hinweis erledigt sich beim Check-out. Wunsch: Vorzeitig abgereist = Zeile wird „Abreise“ und heute reinigbar. Wunsch: Pause mit Dauer in der Liste.
- Angst: Falsch gereinigtes Zimmer mit Gast, VIP-Fehler, Zimmer 424/429-Hinweis „für morgen“ verwirrt.

## Tag 3 08:00 (Ablösung-Info)
- joanna 17 Zimmer (19 Credits), hat 218 (Turn, Allergie-Hinweis nur im Fenster, englisch) und 219; 301 läuft (Hemd). Stand 08:03.

## Feedback Tag 3 (Vormittag)
- joanna: 126/127 (gestern ungereinigt) kamen als nackte Nummern ohne Gast, Art oder Hinweis auf Etage 1 (nicht meine Etagen). 219 (Allergiker) ohne Hinweis, 218 nur englisch im Fenster. Wunsch: Zeile „Allergiker/federfrei“ deutsch + Marker in der Liste; „gestern nicht gereinigt“ als Hinweis.
- Mit 23 Zimmern nach Senas Ausfall ist die Last hoch; keine Zeit-Anzeige.

## Tag 3 12:05
- joanna: DND-Erinnerung 136 um 12:00 mit Ton + dringendem Pop-up (erscheint beim nächsten `open`/inbox). Stand: 10 erledigt/13 offen (532 läuft).
- Tag 3 14:30: Offline-Test ok (Banner, beides nachgeholt). Chat: Fußleiste „Nachrichten“ > „Verstanden“ > „# Housekeeping“; Eingabe Nr. per `look` (Index 7), „Senden“. Ablehnung (Nacharbeit) kommt auch nach Fertigmeldung: Zimmer „Reinigung starten“ dann „Als rein markieren“.

## Feedback Tag 3
- Würde ich gern damit arbeiten? Bei 23 Zimmern nicht gern: Last hoch, keine Zeit-Anzeige, trotzdem Fertig/Start schnell; WLAN-Abbruch wird sauber nachgeholt.
- Größter Ärger: 126/127 als nackte Nummern ohne Art; 219 Allergiker ohne Hinweis; Nacharbeit 431 erst nach dem Fertigmelden ohne Pop-up; Zimmerwechsel 514 nur als „neue Notiz“ bei einem schon freigegebenen Zimmer.
- Zeit gespart: Offline-Warteliste, Pause mit Grund in zwei Tipps.
- Wunsch: Allergiker/„federfrei“ deutsch in der Zeile. Wunsch: „gestern nicht gereinigt“-Marker. Wunsch: Zimmerwechsel als eigene Meldung mit Ziel-Zimmer.
- Angst: Allergiker-Zimmer falsch bezogen; fremde Etagen ohne Erklärung; Schichtende ohne Übergabe der offenen Zimmer.

## Tag 4 08:00 (Ablösung-Info)
- elena 6 (Wäsche 323), joanna 13 (Wäsche 316/414/431; 3 nackte 526/529/533). Stand 08:03: elena 323 läuft (Fenster mit "Hinweise"), joanna 301 läuft. Elena wird 09:00 krank.

## Feedback Tag 4
- Würde ich gern damit arbeiten? Ruhiger Tag ja (joanna 13 Zimmer, davon 3 Suiten ohne Warnung trotz Einschränkung), elena krank: nur Glockeneinträge "genommen", kein "Dienst beendet".
- Größter Ärger: Altzimmer 526/529/533 sind Suiten ohne Art, 0 Credits, 60-80 min je; Wäschewechsel nur als Symbol, beim Fertigmelden keine Bestätigung.
- Zeit gespart: Zwei-Tipp-Fertig, Rückgängig-Fenster, Anreisen schon CLEAN.
- Wunsch: Suite-Marker + Sollzeit auch bei Altzimmern. Wunsch: "Dein Dienst ist beendet" für elena. Wunsch: Wäsche-Text/Bestätigung.
- Angst: Wäsche vergessen und trotzdem gebucht; Suiten bei "keine Suiten"-Einschränkung.

## Tag 5 08:00 (Ablösung-Info)
- elena 5 (301, 323, 525 fertig; 531, 535 offen), joanna 8 (402, 412, 421 fertig; 521, 414 Turn, 417, 524, 530 offen). Elena Zimmer 531/535 noch offen.

## Feedback Tag 5
- Würde ich gern damit arbeiten? Ja bei 6-8 Zimmern; WLAN-Abbruch: Fertig/Start werden nachgeholt, Banner „N Aktionen warten“ ist gut.
- Größter Ärger: Notiz offline geht still verloren (nur Konsolenfehler); 315 (Zimmerwechsel) bei Elena startbar mit Gast, keine Wechsel-Meldung.
- Zeit gespart: Zwei-Tipp-Fertig, Offline-Warteliste.
- Wunsch: Notiz in die Warteliste; Zimmerwechsel als eigene Meldung mit Ziel; Fremdzimmer-Suche ohne Gastname/VIP.
- Angst: Gastname und VIP/Anreise eines fremden Zimmers (229) sichtbar; Zimmer mit Gast betreten.
