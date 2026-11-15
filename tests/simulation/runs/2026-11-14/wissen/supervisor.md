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
