# Wissen supervisor (Bedien-Notizen)
- `ui.mjs sup1 open /` -> /supervisor. Menü: Übersicht, Tagesplanung (/planung), Zimmer, Nachrichten, Grundriss (/floor-plan), Übergabe (/supervisor/handover), Gästeanfragen, Gästezugang, Arbeitsdaten (/supervisor/workdata).
- `tap "Profil"` findet nichts; /settings und /housekeepers sind für Supervisor nicht erreichbar (Umleitung/404).
- Housekeeper-Liste: `api GET /api/housekeepers` (id, hkType, hkLevel, homeFloors, hkRestrictions ...). Lucia Ferrari id cmwgo9rsm000409rw6rw8auz4 (Vollzeit, Level 2).
- `PATCH /api/housekeepers/<id>`: hkLevel -> 403 HK_LEVEL_DM_ONLY für Supervisor. homeFloors nur als Array (`[2]`, zurück `[]`), String -> 400.
- Vor Listenimport: Board/Grundriss leer + Hinweis "Zum Planungshub"; Übergabe-Seite zeigt trotzdem "100% released" (irreführend).
- Sprachabfrage "Deutsch behalten" erscheint auf jeder Seite; ignorieren.
- `tap <Zahl>` = Nummer des Bedienelements (nicht Zimmernummer!) und `tap "Text"` nimmt den ERSTEN Treffer (bei "Maria Silva" der Chip oben "Wer arbeitet heute?" -> meldet Kraft ab). Zimmer erst per `look --suche "102, "` Nummer holen.
- Zuteilen im Grundriss: "Mehrere Zimmer wählen" -> Etage-Knopf -> Zimmer antippen -> Housekeeper-Knopf in der unteren Leiste (2. Treffer, Index ~40) -> POST /api/rooms/bulk-assign. Der Dialog "Zuteilung ... Speichern" im Zimmerfenster speicherte bei mir nicht.
- Vor Bestätigung sieht Sup den DM-Entwurf nicht (0/128, "Vorschlag bereit · 1 Hinweise"), Handzuteilung geht aber direkt live.
## Ablösung: Wege (Stand Tag 1, 11:15)
- Geräte: `ui.mjs sup1|sup2`; `look --suche "<Text>"` liefert Nummern, `tap <Nr>` danach sofort (Nummern springen nach jeder Aktion!). Zimmer suchen: Grundriss -> Knopf "Zimmer suchen…" -> `fill 13 <Zimmer>` -> erstes Ergebnis antippen.
- Abnehmen: /supervisor, Eintrag in "Freigabe-Warteschlange" antippen -> Dialog "Rein · zu prüfen" -> "Prüfen & freigeben" (POST /api/rooms/<id>/status {"status":"INSPECTED"}) -> "Schließen". Direktknopf in der Liste gibt ohne Dialog frei. Ein "Alle freigeben" gibt es nicht. Skript: Schleife über `look --suche "wartet seit"`.
- Ablehnen: im Dialog "Zurückschicken (Nacharbeit)" -> Text im Feld (`fill 7 "..."`, oder Schnellwahl "+ ...") -> "Zurückschicken" (ohne Text gesperrt). POST status {"status":"PICKUP","note":"..."}; Zimmer bleibt bei derselben Kraft.
- Zuteilen: Grundriss -> "Mehrere Zimmer wählen" (oder Liste je Zimmermädchen) -> Etagen-Karte (nicht den "Etage N"-Knopf, der wählt die ganze Etage!) -> Zimmer antippen -> unten Housekeeper-Knopf = POST /api/rooms/bulk-assign {roomIds, attendantId}. Der Dialog-Knopf "Zuteilung/Speichern" im Zimmerfenster ging bei mir nicht.
- Krankmeldung: Grundriss -> Chip der Kraft unter "Wer arbeitet heute?" (1 Tipp, POST /api/housekeepers/<id>/absent {"absent":true}, Rücknahme gleicher Chip). Es wird nichts verteilt, Zimmer erscheinen unter "Offen (nicht zugeteilt)".
- Rush: als Supervisor NICHT gefunden (Zimmerdialog hat keinen Knopf). Rush kommt vom FO als Meldung "Anreise dringend".
- Gästezugang: Menü "Gästezugang (QR/NFC)" = /supervisor/guest-access; Codes sind für alle Zimmer schon da, "Neu erzeugen" je Zimmer macht den alten ungültig. Gästeanfragen: /supervisor/guest-requests. Service-Liste: /supervisor/service ("Alle aufklappen").
- Zimmerdialog in Arbeit: im Grundriss nur lesbar, in /supervisor/service mit Knöpfen; "Auf Unrein setzen" bei In Arbeit wirkte nicht (414).
- Rechte: Level ändern 403 HK_LEVEL_DM_ONLY. Berechtigungssystem blockiert manche `api`-Schreibaufrufe (absent); Oberfläche nutzen.
- Abnahme-Schleife: `look --suche "wartet seit"` zeigt nur bei Treffer; Eintrag `look --suche "<Zi> wartet"` -> tap -> "Prüfen & freigeben" -> "Schließen". Queue füllt sich ständig nach.
- Mangel melden (B9) als Supervisor: kein Knopf gefunden (Stand 12:06). Trace-Abteilung "Technik" im /supervisor/service-Dialog braucht 2 Tipps, wirkte nicht.
- 414 (Late Check-out): Dialog zeigt "Pausiert · Gast im Zimmer", "Auf Unrein setzen" bleibt wirkungslos.
- DND-Hinweis 12:01 (dringend) kommt bei beiden Sups.
- Zwei-Tipp-Knöpfe (Trace hinzufügen, Auf Unrein) nur mit `tap2 <nr>`. Zimmerdialog in /supervisor/service erst nach "Alle aufklappen". Technik-Trace geht (201), echter Mangel-melden-Weg fehlt.
- Chat: /chat -> "# Housekeeping" (Nr. aus look) -> fill Textfeld -> tap Senden. Gast-Mangel: Mängel-Kachel -> Eintrag -> "Zimmer mit Verlauf öffnen"; Foto nicht sichtbar.
- Zimmerwechsel 518: nur FO-Notiz im Zimmerdialog/Übergabe, keine Freigabe-Funktion.
## Tag 1, 14:10
- Umverteilung "Ablehnen": 1 Tipp (Button in /supervisor und /floor-plan), ohne Rückfrage. Fatima im Grundriss-Chip "(aktiv)" = anwesend.
- Chat-Lesebestätigung: "✓ Gelesen von X von N" nur Zahl, keine Namen.
- 402 OOO aufheben: /supervisor Hinweis "1 Zimmer werden heute nicht gereinigt" -> "Zimmer 402 öffnen" -> `tap2` "Auf Unrein setzen". Grundriss-Dialog hat keinen Knopf.
- Zimmer-Notiz schreiben: Grundriss -> "Zimmer suchen…" (Nr. aus look --suche) -> fill Notizfeld -> Senden (POST /api/rooms/<id>/notes). Nach `key Escape` verschieben sich die Nummern; Benachrichtigungs-Panel öffnet sich bei falscher Nummer.
- Freigabe-Schleife: im Dialog sind [0]=Schließen, [1]=Prüfen & freigeben. Skript im Scratchpad abn.sh.
- /supervisor Etagenfilter: `choose <Nr> "Etage 4"`, Nr. per look --suche "Alle Etagen" holen; freie Zimmer ohne Anreise erst im Dialog sichtbar ("ERWARTETE ANREISEN").
## Tag 2, 08:00
- Plan-bestätigt-Meldung kommt (Glocke, Knopf "Benachrichtigungen (N)"). Bulk-Assign: Grundriss -> "Mehrere Zimmer wählen" -> Etagen-Karte -> Zimmer -> Balken-Knopf der Kraft (Index vor den Etagenkarten; nicht der Chip "Wer arbeitet heute?" weiter unten).
- Anreisen: /supervisor Kachel "Anreisen geprüft x von y". VIP + "kommt hh:mm": /supervisor/service -> Kachel "Besonderheiten" -> "Alle aufklappen".
- Tag 2 11:00: Krankmeldung = 1 Tipp auf Chip, nichts auto-verteilt. Zimmer-Notiz erledigen: Zimmerfenster -> "Erledigt" (Note PATCH), danach "Wieder öffnen". Gästeanfragen: Liste springt, Karten ohne Zimmerfilter -> vor "Erledigt" erst look --mehr lesen. Chat: Datenschutz-Dialog bei jedem Öffnen "Verstanden"; Direktnachricht "+ Neue Direktnachricht" -> Person -> Textfeld -> Senden; Lesestatus "✓✓ Gelesen" im Verlauf. Ablehnen: Dialog -> Zurückschicken -> Schnellwahl "+ Minibar nicht aufgefüllt" -> Zurückschicken.
- Warteschlange: sortiert nach Zimmernummer, kein VIP-/ETA-Filter; Nummern nach jedem Tipp neu holen.
## Feedback Tag 2 (Vormittag)
- Arbeiten: ja, Grundriss-Zuteilen ist schnell, aber der Spitzentag zeigt "Überlast" bei allen 8 Kräften und keine Warnung bei Suiten oder Level, so entscheide ich blind.
- Größter Ärger: VIP-Anreisen (524 um 11:00) liegen in der Freigabe-Warteschlange nach Zimmernummer, kein Filter/Sortierung nach Ankunft; Konflikt 523 (Late Check-out bis 15:00 vs. VIP 11:30) wird nirgends markiert.
- Zeit gespart: Mehrfachzuteilung (3 Zimmer in 4 Tipps), Schnellwahl bei Ablehnung, Chat mit "Gelesen"-Haken.
- Wunsch: Warteschlange nach ETA sortieren + VIP-Filter; Warnung "Anreise gefährdet" vor ETA; Notizen mit Datum; Grundriss-Knopf mit Auslastung je Kraft; Sammelmeldung statt 28 Ausgecheckt-Pop-ups.
- Angst: Ein-Tipp-Krankmeldung ohne Rückfrage und springende Listen (falsche Karte erledigt).
## Tag 2, 12:10 (Ablösung)
- Bleiber-Zimmerfenster (126): Knöpfe nur Status/Zuteilung/DND/Trace; „Gast ausgecheckt“ nur bei Turn/Abreise (523) -> Supervisor kann Bleiber nicht auschecken und die Art nicht ändern. Art kommt aus /api/lists/supervisor `kind`.
- 523-Korrektur: Fenster -> `tap2` „Auf Unrein setzen“ (Freigabe zurück), Trace Housekeeping per fill + `tap2` „Trace hinzufügen“; kein Pausiert-Kennzeichen.
- Warteschlange zeigt jetzt „VIP … ETA hh:mm“ im Eintragstext; Eintrag per `look --suche "<Zi> wartet"`. abn.sh im Scratchpad läuft ~30 Zimmer in ~2 Min je Supervisor.
- Tagesfortschritt-Kachel = freigegeben/145 je Etagengruppe; DND_REMINDER geht an beide Supervisoren (rollenweit).
- 311 zurück in Betrieb: /supervisor Hinweis „1 Zimmer werden heute nicht gereinigt“ -> Zimmer öffnen -> tap2 „Auf Unrein setzen“. Warteschlange hat jetzt Direktknöpfe je Eintrag (Prüfen & freigeben / Nacharbeit). Freie Zimmer für Wechsel nur per api /api/rooms (occupancy VACANT, INSPECTED, arrivals leer).
## Feedback Tag 2
- Arbeiten damit: ja, mit Abstrichen. Grundriss-Zuteilen, Mehrfachwahl, Schnellwahl bei Ablehnung und die Direktknöpfe in der Freigabe-Warteschlange (neu) sind schnell; Chat mit „Gelesen von x von y“ hilft.
- Größter Ärger: Ausnahmen, die der Betrieb ständig hat, bildet die App nicht ab: Bleiber, die früh abreisen (kein Knopf, keine Art-Änderung, nur „Auf Unrein“ + Trace), Late Check-out gegen VIP-Ankunft (523: freigegeben obwohl Gast im Zimmer, kein Marker), Zimmerwechsel ohne Freigabefunktion und ohne „freie Zimmer“-Suche, Gast-Mangel ohne Foto.
- Zeit gespart: Mehrfachzuteilung, Schnellwahl-Gründe, Warteschlange mit VIP/ETA-Text, 1-Tipp-Krankmeldung.
- Wunsch: Warteschlange nach ETA/VIP sortieren und filtern. Wunsch: ETA-Warnung 60 Min vor Ankunft statt Stundenticker. Wunsch: „Art ändern“ + „Gast ausgecheckt“ für Bleiber beim Supervisor. Wunsch: Suche „freie, freigegebene Zimmer ohne Anreise“ für Zimmerwechsel + Freigabeknopf. Wunsch: Umverteilungsvorschlag mit Zimmerzahl/Ziel der Kraft, ohne begonnene/fertige Zimmer. Wunsch: Lesebestätigung mit Namen. Wunsch: Sammelmeldung statt 28+ „Ausgecheckt“-Pop-ups.
- Angst: 1-Tipp-Krankmeldung und Ablehnen ohne Rückfrage; Zimmer 523 wieder „Unrein“ obwohl Gast drin (Housekeeperin könnte hineingehen); veraltete Vorschläge („183 Min“), die ein Supervisor in Hektik bestätigt; Behelfe per Freitext-Trace gehen morgen verloren.
## Tag 3, 08:00
- Zimmerlogbuch/„letzte Reinigung“ gibt es nur per `api GET /api/rooms/<Nr>/detail` (logbook). Fenster in Grundriss und /supervisor zeigen es nicht. Zimmer ohne Tagesplan-Eintrag stehen nicht in /supervisor/service, nur im Grundriss („Leer“) und /supervisor mit Etagenfilter (`choose <Nr> "Etage 1"`, dann Kachel „126, Geprüft…“).
- Unrein: /supervisor Kachel -> `tap2 1` „Auf UNREIN setzen (neue Abreise)“. Danach hängt die Alt-Zuteilung von gestern am Zimmer -> im Grundriss „Mehrere Zimmer wählen“ -> Etagen-Karte (Knopf „1 2 Linen…“) -> Zimmerkachel antippen öffnet Fenster -> `choose <Auswahl> "#1 Joanna Kowalska"` -> `tap2 Speichern` (POST /rooms/<id>/assign) – geht diesmal. Oder `api POST /api/rooms/<id>/assign {"attendantId":..,"confirmStarted":false}`.
- Anreise-Freigabe: Direktknopf „Prüfen & freigeben“ steht direkt hinter dem Eintrag (Nr = Eintrag+1), 1 Tipp, POST status INSPECTED.
- Engpass-Anzeige: Kräfte-Zeile „Überlast“ je Kraft; keine „Personal reicht nicht“-Zeile beim Supervisor.
- Tag 3 09:00: Krankmeldung = Chip in „Wer arbeitet heute?“ (Index ~73), Zimmer werden „offen“ (Supervisor-Liste zeigt sie noch bei Sena). „Nicht im Service“: /supervisor Etagenfilter -> Kachel -> `tap2` Nr. 2, kein Grund, OUT_OF_SERVICE, Zähler zu reinigen -1, erscheint in „nicht gereinigt“. Zurück: „Zurück ins Inventar (UNREIN)“. Verteilen: `api POST /api/rooms/bulk-assign {roomIds,attendantId}` geht.
## Feedback Tag 3 (Vormittag)
- Mit 4–5 Kräften für 85 Zimmer sehe ich nur „Überlast“-Etiketten; keine Hochrechnung „schafft es bis 16:30 nicht“, keine Startzeit/Sollzeit im Zimmerfenster (Maria sitzt 2 h in 304, nur per api sichtbar), keine Warnung bei 3 Suiten für Petra.
- Zimmer 126/127 standen morgens „freigegeben“ obwohl gestern nicht gereinigt; Verlauf nur per api, Alt-Zuteilungen von gestern hängen an den Zimmern. Wunsch: beim Morgen-Init Zimmer mit letztem Eintrag DIRTY nicht auf INSPECTED setzen, oder Hinweis „Letzte Reinigung: gestern 09:00“.
- „Nicht im Service“ ohne Grund und ohne Gast-/FO-Meldung; Zähler stimmen (zu reinigen −1), FO sieht nur „OUT_OF_SERVICE“. Wunsch: Grund-Auswahl („Personalmangel, Gast informiert“) + Meldung an FO + Marker „nachholen“.
- Queue weiter ohne ETA/VIP-Sortierung (VIP 337 ETA sprang auf 10:00 und stand hinten); Suiten-Abnahme ohne Checkliste/Foto. Zeit gespart: Direktknopf „Prüfen & freigeben“, bulk-assign per api. Angst: Ein-Tipp-Krankmeldung, unsichtbare Überlast, Gast steht vor ungereinigtem Zimmer.
## Tag 3, 12:10
- Glocke: Knopf „Benachrichtigungen (50)“, Liste chronologisch absteigend, Deckel 50; Check-outs „Ausgecheckt · 10:00“ je Zimmer einzeln. api mit `--speichern <Datei>` für lange Antworten. Queue-Abnahme per api: `api POST /api/rooms/<id>/status {"status":"INSPECTED"}` (Ids aus /api/lists/supervisor, status CLEAN) ~0,7 s je Zimmer.
- Sammelmeldung „heute nicht gereinigt“: keine Funktion; Behelf Chat `/chat` -> Datenschutz „Verstanden“ -> „# Front Office“ (Nr. per look --suche) -> fill Textfeld -> Senden (nächste Nr.).
## Tag 3, 14:30
- Mangel-Dialog (Hinweis „Mangel gemeldet“) hat nur Kategorie/Text/Zeit, kein Foto; Zimmerfenster „MÄNGEL“-Abschnitt ebenfalls. DM-Chat: /chat -> Direktnachricht-Eintrag (Felix Ott) -> Textfeld (Nr. via look --suche „Nachricht“) -> Nr+1 = Senden. Nummern in /chat nach Datenschutz „Verstanden“ anders als ohne Dialog.
- Zimmer-Notiz vom FO zu 514 nur per api detail lesbar (notes[].body); freie Zimmer: api /api/rooms filtern (INSPECTED, VACANT, arrivals leer).
## Feedback Tag 3
- Würde ich damit arbeiten? Mit 4 Kräften nur mit Krücken: Zuteilen und Abnehmen sind schnell, aber der Engpass selbst wird von der App nicht geführt.
- Größter Ärger: Marias Last waren am Ende nur Suiten (17 Zimmer, ca. 1080 Min gegen ca. 260 Min Restschicht), die App zeigt nur „Überlast“ ohne Hochrechnung, ohne Zielzimmer und ohne Warnung bei Level 1 + Suite; ich musste rechnen und per api verteilen.
- „Nicht im Service“ ohne Grund und ohne Meldung an FO/Gast; 323 stand weiter bei der kranken Sena; „heute nicht gereinigt“ als Sammelliste an FO/DM gibt es nicht (nur Chat-Text), Übergabe ist englischer Fließtext.
- Gast-Mangel 322 ohne Foto beim Supervisor, belegtes Zimmer „Außer Betrieb“ ohne Rückholhinweis; Zimmerwechsel nur als Notiz/Chat, keine Freigabe, keine freie-Zimmer-Suche.
- Zeit gespart: Direktknöpfe „Prüfen & freigeben“, Schnellwahl bei Ablehnung, bulk-assign, Lesebestätigung (Zahl).
- Wunsch: Engpass-Zeile „Personal reicht nicht: Bedarf N Min, Kapazität M Min“ + Vorschlag, was liegen bleibt; Knopf „Heute nicht reinigen“ (Bleiber, mit Grund, Meldung an FO/Gast) + Sammelliste; Stufe der Kraft und Suite-Warnung im Zuteilen-Dialog; Foto im Mangel-Dialog; Wechsel-Freigabe mit freier-Zimmer-Suche.
- Angst: Gast vor ungereinigtem Zimmer ohne Vorwarnung, Ein-Tipp-Krankmeldung, Level-1-Kraft in Suiten ohne Warnung, bewusst verschwiegene Rückstände beim Schichtwechsel.
## Tag 4, 08:00
- Morgen-Befund „freigegeben obwohl nie gereinigt“: sichtbar nur im Zimmerlogbuch (`api GET /api/rooms/<Nr>/detail` -> logbook, letzter Eintrag IN_PROGRESS statt CLEAN). Übergabe/Kacheln/Tageszahlen zeigen nichts; Zimmer ohne Tagesplan-Eintrag fehlen in /api/day-numbers rows und /api/lists/supervisor, stehen nur in /api/rooms + Grundriss/Etagenfilter-Kachel.
- Sammel-Korrektur: Ids aus `api GET /api/rooms --speichern <Datei>`, dann `api POST /api/rooms/<id>/status {"status":"DIRTY"}` (0,5 s je Zimmer, auch für fremde Etagen mit dem Gerät der zuständigen Sup) und `api POST /api/rooms/bulk-assign {roomIds,attendantId}`. Direktknopf Warteschlange: `look --suche "<Zi> wartet"`, `tap <Nr+1>`.
## Tag 4, 12:30
- DND_REMINDER geht rollenweit an beide Sups (targetUserId null). Alte Gästeanfragen: GET /api/guest-requests, PATCH /api/guest-requests/<id> {"status":"DONE"}. Mängel-Fotos: defects[].photoPath in /api/rooms, GET /api/uploads/... 200; UI zeigt kein Bild. Check-out zurücknehmen gibt es nicht (518).
- Die 26 nachträglich Unrein gesetzten Zimmer sind in keiner Zahl; Fortschritt nur per api /api/rooms (status je Zimmer).
## Feedback Tag 4
- Würde ich damit arbeiten? Der ruhige Tag lief gut, aber nur weil ich per api gearbeitet habe; Oberfläche allein reicht für Sammelkorrekturen nicht.
- Größter Ärger: 26 gestern nie gereinigte Zimmer standen „Geprüft“, ohne Hinweis in Übergabe/Kacheln/Zahlen; nach der Korrektur fehlen sie in den Tageszahlen und in meiner Liste, um 12:30 war noch keines begonnen und niemand merkt es.
- Größter zweiter Ärger: FO-Fehl-Check-out (518) nicht erkennbar und nicht rücknehmbar; DND-Erinnerung kommt bei beiden Sups statt bei der zuständigen.
- Zeit gespart: Direktknöpfe „Prüfen & freigeben“, bulk-assign, Ein-Tipp „Erledigt“ in Gästeanfragen.
- Wunsch: Morgen-Check „Zimmer ‚Geprüft‘ ohne Reinigung seit gestern“ als Warnkachel mit Sammelknopf „alle auf Unrein + zuteilen“.
- Wunsch: nachträgliche Zimmer in Tageszahlen/Supervisor-Liste aufnehmen (Zähler „x von 26“); Wäsche-Symbol in Warteschlange; Foto im Mangel-Fenster; „Check-out zurücknehmen“; Gästeanfragen „alte schließen“.
- Angst: Gast zieht in ein Zimmer, das nie gereinigt wurde; stille Fehler ohne Zähler; Ein-Tipp-Krankmeldung.
## Tag 5, 08:00
- Zimmerwechsel (B5): es gibt KEINE Freigabe-Funktion. Behelf: FO-Trace an 315 sehen (/supervisor/service -> Alle aufklappen -> 315), Notiz an 315 und 219 (Grundriss -> Zimmer suchen -> Zimmer antippen -> Notizfeld -> Senden, 5 Schritte je Zimmer). 219 steht schon INSPECTED/leer.
- Außer Betrieb: Grundriss-Fenster zeigt Grund nur als Technik-Notiz + "bis TT.MM.JJ" (Standarddatum +7 Tage). Zählung "nicht gereinigt" bleibt 0.
- Krankmeldung: Chip im Grundriss (1 Tipp), Zimmer bleiben bei der Kranken; Verteilen per `api POST /api/rooms/bulk-assign {roomIds,attendantId}` (Ids aus /api/rooms, attendants[].id). Abnahmen: Ids der CLEAN-Zimmer aus /api/lists/supervisor (housekeepers[].rooms[]) -> api POST /rooms/<id>/status INSPECTED.
- Zimmer suchen im Grundriss: `open /floor-plan`, tap 12, fill 13 <Nr>, Treffer-Nr per look --suche; nach Escape neu `open`, sonst öffnet sich das Benachrichtigungs-Panel.
## Gesamt-Feedback Woche
- Note 3 (befriedigend): Tagesgeschäft (Zuteilen, Abnehmen, Chat) trägt, Ausnahmen nicht.
- Würde ich gern damit arbeiten? Ja, wenn die Ausnahmen abgebildet sind; heute noch mit api-Krücken für Sammelaktionen.
- Wunsch 1: Zimmerwechsel mit Freigabe (Zielzimmer wählen, Quelle -> Abreise-Reinigung, Ziel belegt, Meldung an FO/HK).
- Wunsch 2: Engpass-/Überlast-Hochrechnung (Bedarf vs. Kapazität) und Krankmeldung mit Rückfrage + Verteilvorschlag mit Zielzahl.
- Wunsch 3: Foto, Grund und echte Dauer bei Mängeln/Außer Betrieb sichtbar; Warteschlange nach ETA/VIP sortiert; Art ändern/Check-out zurück für Bleiber.
- Angst: Ein-Tipp-Krankmeldung/Ablehnen ohne Rückfrage, nie gereinigte Zimmer als "Geprüft", belegtes Zimmer freigegeben/Gast im Zimmer.
- Gut: Mehrfachzuteilung, Direktknöpfe "Prüfen & freigeben", Schnellwahl bei Nacharbeit, Chat mit Gelesen-Zahl, Notizen/Traces je Zimmer.
## Tag 5, 16:30
- Übergabe /supervisor/handover: englischer Auto-Text (Zeitraum 4/8/12 Std), "Needs a decision" nennt Nacharbeit und Außer-Betrieb-Zimmer, aber keine Krankmeldung, keinen Zimmerwechsel, keine Gründe. Kein Freitextfeld für eigene Übergabe.
## Feedback Tag 5
- Würde ich gern damit arbeiten? Ja für den Normalfall: Abnehmen und Zurückschicken mit Grund laufen, die Kraft bekommt Ton und Pop-up.
- Größter Ärger: Ausnahmen des Tages (Zimmerwechsel 315/219, Krankmeldung Lucia, Sperren 424/517/320, Mangel 337) sind weder in den Zählern noch in der Übergabe; Übergabe ist englisch und ohne Gründe.
- Ärger 2: Als Supervisor kann ich keinen Mangel melden (112) und sehe bei "In Arbeit" weder Start noch Minuten vs. Sollzeit.
- Zeit gespart: Direktknopf "Prüfen & freigeben", Schnellwahl bei Nacharbeit, Mehrfachzuteilung.
- Wunsch: deutsche Übergabe mit Freitext + Auto-Punkten (Krank, Wechsel, Sperren mit Grund/Dauer).
- Wunsch: Knopf "Mangel melden" mit Foto; "Zurück in Betrieb" im Grundriss-Fenster; Start/Minuten im Zimmerfenster.
- Angst: Spätschicht erfährt von Lucias Ausfall/Zimmerwechsel nichts; gesperrtes oder nie gereinigtes Zimmer wird verkauft.
## Gesamt-Feedback Woche (Supervisor)
- Würde ich gern damit arbeiten? Ja, der Alltag (Zuteilen, Abnehmen, Chat) trägt; Ausnahmen und Sammelaktionen nur mit api-Krücken. Note 3.
- Ärgernis 1: Ausnahmen nicht abgebildet: Zimmerwechsel ohne Freigabe, Bleiber/Check-out nicht änderbar, belegtes Zimmer "Geprüft", Sperren ohne Grund/Dauer/Zähler.
- Ärgernis 2: Keine Engpass-Führung: nur "Überlast", keine Hochrechnung; Krankmeldung und Ablehnen mit 1 Tipp ohne Rückfrage; kein Rückblick auf nie gereinigte "Geprüft"-Zimmer (Tag 4: 26 Zimmer).
- Ärgernis 3: Information fehlt: kein Foto bei Mängeln, keine Start/Sollzeit, Lesebestätigung nur als Zahl, Übergabe englisch und ohne Krankmeldung/Wechsel.
- Zeit gespart: Direktknöpfe "Prüfen & freigeben", Schnellwahl-Gründe, Mehrfachzuteilung/bulk-assign, Chat mit Gelesen-Zahl.
- Wunsch 1: Zimmerwechsel mit Zielwahl, Freigabe und Meldung an FO/HK.
- Wunsch 2: Engpass-Hochrechnung und Krankmeldung mit Rückfrage + Verteilvorschlag.
- Wunsch 3: Mangel melden (Supervisor) mit Foto sichtbar; Sperren mit Grund/Dauer und "Zurück in Betrieb"; Sperren in Zählern.
- Wunsch 4: Warteschlange nach ETA/VIP sortiert; Start/Minuten vs. Sollzeit je Zimmer.
- Wunsch 5: deutsche Übergabe mit Freitext, Krank/Wechsel/Sperren; Lesebestätigung mit Namen.
- Angst: stille Fehler (nie gereinigtes Zimmer geprüft, Gast im Zimmer freigegeben), Ein-Tipp-Krankmeldung, Spätschicht ohne Info.
