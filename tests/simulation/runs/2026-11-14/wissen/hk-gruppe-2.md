# Wissen hk-gruppe-2
- Start: `open /` -> /attendant. Sprache: Knopf "Andere Sprache …" (Index ~4) dann Option "English".
- Zimmer antippen -> Fenster; "Reinigung starten" / "Start cleaning"; Schließen = "Schließen"/"Close". tap "Text" funktioniert.
- Fertig: "Mark clean · to inspect". Pause-Knopf im Fenster bei In Arbeit. Meldungen: Knopf Glocke, "Alle gelesen".
- Tag 1: aylin 17 (+2 um 08:02 = 19), lucia 16, grace 17. Hinweistexte "Same floor/section…" sind englisch.
- Fertig melden: im Zimmerfenster "Als rein markieren · zur Prüfung"; Fenster danach per "Schließen" zu. "Reihenfolge ändern" ist Umschalter.
- Rechte-Test: `api POST /api/rooms/<id>/assign`, `/api/rooms/bulk-assign` -> 403; `PATCH /api/arrivals/<id>` -> 403. Lucia id cmwgo9rsm000409rw6rw8auz4.
- Ablösung: Tag 1 Stand 12:03: aylin 21 Zimmer (8 erledigt, 336 läuft), lucia 19 (8 erledigt, 129 läuft), grace 19 (4 erledigt, 309 läuft). Fenster-Taps per Zimmer-Gastname funktionieren (tap "Mr. Test 013"), danach "Als rein"/"Mark clean" bzw. "Reinigung starten"/"Start cleaning", dann "Schließen"/"Close". Bei Namen mehrfach in Liste kann ein falsches Zimmer getroffen werden - Zimmernummer im Fenster prüfen.
- Sortierung ändert sich nach Check-outs: Turns (ausgecheckt) wandern nach vorn. Service Now (Gast fordert "jetzt reinigen") kommt oben mit Meldung. VIP-Icon = Stern.
- Befunde bisher: B2 keine Start-/Laufzeit; Late-Check-out-Uhrzeit (323) nicht sichtbar; 218 (Level 1 Allergiker) ohne Hinweis; englische Hinweistexte in DE-App.

## Ergänzung Tag 1 Nachmittag
- Chat/Abteilungsnachricht: Fußleiste „Nachrichten“ (Messages) > „# Housekeeping“; in der englischen App bleibt der Text deutsch (keine Übersetzung). Offline-Banner siehe hk-gruppe-1. Stand 14:14: aylin 9 erledigt (534 läuft), lucia 10, grace 5? (309,325 fertig, 16 Zimmer).

## Tag 2 08:00
- grace Englisch: "Start cleaning", "Close", "Mark clean · to inspect". Zimmerfenster zeigt "Arrival HH:MM", "VIP amenity". Alte Notizen/Gästeanfragen von gestern stehen noch (518 Zimmerwechsel, 328 Reinigungswunsch 10:01).
- Tag 2: grace krank: Handy zeigt "All done – thank you!", kein Krank-Hinweis, Zimmer weg per "Room removed". Altlast: 328 Reinigungswunsch 10:01 von gestern, 518 Zimmerwechsel-Notiz.

## Feedback Tag 2 (Vormittag)
- Ich arbeite gern damit, aber 17 Zimmer an einem Spitzentag mit 3 Etagen ist hart.
- Ärger: 328 stand wegen eines Wunsches von gestern oben; Englisch bei Grace nur halb (Hinweise englisch).
- Zeit gespart: Fertigmelden mit zwei Tipps, VIP/Anreise im Fenster.
- Wunsch: Nach Krankmeldung klare Meldung „Dein Dienst ist beendet“; Warnung bei zweitem gestarteten Zimmer.
- Angst: Zimmer ohne Rücksprache wegzunehmen (grace 09:00), alte Gast-Notizen.

## Feedback Tag 2
- Würde ich gern damit arbeiten? Ja, aber 17-20 Zimmer an drei Etagen ist hart; fertig = nur „Alles erledigt – danke!“.
- Größter Ärger: Altlast 328 (Reinigungswunsch von gestern) oben; 333 wurde abgelehnt („Bad nicht trocken“) ohne Ton — nur im Fenster zu sehen; zwei Zimmer gleichzeitig „In Arbeit“ ohne Warnung.
- Zeit gespart: Fertigmelden in zwei Tipps, VIP/Anreise im Fenster, Nacharbeit mit Grund.
- Wunsch: Ton/Pop-up bei Ablehnung. Wunsch: Nach Krankmeldung „Dein Dienst ist beendet“. Wunsch: Wenn ich fertig bin, Angebot „Kollegin helfen“ statt Stillstand.
- Angst: Zimmer ohne Rücksprache wegzunehmen, alte Gast-Notizen, Nachricht unbemerkt.

## Tag 3 08:00 (Ablösung-Info)
- lucia 16 Zimmer (19,5 Credits), sena 15 (17,25). Hemd bei 131 (lucia), 124 (sena). Zimmerart/Suite nirgends sichtbar. Start: `tap "<Zeilentext>"` dann `tap "Reinigung starten"`. Stand 08:03: lucia 222 läuft (Service Now-Wunsch von gestern 10:02 als Altlast im Fenster), sena 112 läuft.

## Feedback Tag 3 (Vormittag)
- lucia (Level 1): Gast-Wunsch „jetzt reinigen“ (231) kam nur als „neuer Gastwunsch“ ohne Pop-up; die Zeile ist nicht markiert. Nacharbeit 222 mit Grund und dringendem Pop-up war gut.
- sena (krank 09:00): Ihr Handy zeigt nur „Zimmer von deiner Liste genommen“ (9 Meldungen), kein „Dein Dienst ist beendet“. Level-1-Kräfte sehen Suiten nirgends als solche; ich merke es erst an den Credits. Wunsch: Hinweis „anspruchsvolles Zimmer / Hilfe holen“.

## Tag 3 12:05
- Stand: lucia 9 erledigt/8 offen (228 läuft). Nummern per `look --suche <Zimmer>` (Treffer-Zeile), dann tap, dann „Als rein markieren“/„Reinigung starten“.
