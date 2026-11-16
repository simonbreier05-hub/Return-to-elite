# Wissen leitung (dm, iPad)
- `open /` -> /duty-manager. Menue: Haus, Tagesplanung, Zimmer, Nachrichten, Einstellungen (Tap "Einstellungen" -> /settings).
- Hinweis-Dialog "Deutsch behalten" erscheint ggf. oben.
- Einstellungen: Housekeeper-Tabelle weit unten (look --mehr). Je Zeile 8 Elemente: Typ (auswahl), Stufe (auswahl 1/2/3), Stammetagen (Text "3,4"), Tagesziel (number), Checkboxen: Keine Suiten, Keine VIP, Keine Allergiker, Aktiv. Zeilen alphabetisch: Aylin 21.., Elena 29, Fatima 37, Grace 45, Ingrid 53, Joanna 61, Lucia 69, Maria 77, Petra 85, Sena 93 (Nummern aendern sich je look!).
- Speichern: choose/Checkbox sofort; Textfeld (Etagen) erst beim Wegtippen (tap auf anderes Feld), NICHT per Enter.
- API: `api PATCH /api/housekeepers/<id>` Body {hkType: VOLLZEIT|TEILZEIT|AZUBI|EXTERN, hkLevel, homeFloors:[1,2], hkRestrictions:["NO_SUITE"], hkActive:false}. `api GET /api/housekeepers` Liste mit IDs (`--speichern <datei>` bei langer Ausgabe).
- IDs: Maria cmwgo9rrm000009rwt5eeyk79, Aylin ...rrz000109rw9ajwgfmc, Petra ...rs7000209rwkugggsxi, Lucia ...rsm000409rw6rw8auz4, Elena ...rsu000509rwfsc5549k, Fatima ...rt2000609rwuodloo67, Grace ...rts000909rwdt6t48ic, Joanna ...rtb000709rwy74dyg90, Sena ...rtj000809rwb2tye9my, Ingrid ...rsf000309rw3ohclg68 (inaktiv).
- Einstellungswerte (Stand Tag 0): max Etagen/HK 2; Min/Credit 40; Zimmer Vollzeit 10-11, Teilzeit 6-7, Azubi 6-7; Credit-Toleranz 1,5; Max Suiten/HK 2; Suite ab Credit 1,5; Krankmeldung-Vorschlag 0; Late Check-out ab 660; DND-Erinnerung 12; Schicht 450; Waeschewechsel alle 3 Naechte. Credit-Stufentabelle nicht sichtbar.
- Startseite: Kacheln Anreisen/Abreisen/DND/Defekte, Tabs Live-Listen; "Tagesplanung" fuer Listen-Import (/planung).
- /planung: `drop <5 pdfs>` (Pfade einzeln, tests/simulation/opera/tag-N/{arrivals,departures,forecast,inhouse,traces}_*.pdf) -> alle 5 "gelesen"; `tap "Listen übernehmen"` -> "übernommen", dann Knopf "Weiter: Team". 2 Aktionen. Reiter Listen/Team/Etagen/Plan (Schritt x von 4).
- Turns/Wäsche/Traces nur per `api GET /api/planung/house --speichern <datei>` (floors[].tiles[]: kind STAYOVER/DEPARTURE/ARRIVAL/TURN/EMPTY, laundry, openTraces). Plausibilität: `api GET /api/import/plausibility`.
- Team-Schritt: Vorauswahl enthaelt Sena+Amara -> abtippen. Etagen: Person antippen (Sup 153/154), dann "Lukas Hoffmann auf Etage 3 einteilen" usw. HK-Etagen nicht noetig. "Weiter: Plan" -> "Plan erstellen" (~3 s) -> Vollbild Tagesplan; Hinweise erst nach Tipp auf "Vorschlag bereit"; Liste je Kraft: Tab "Liste je Zimmermädchen"; Knopf "Plan prüfen und bestätigen" unten.
- Mittags Kraft dazu: /planung -> "Weiter: Team" -> Person antippen -> "Weiter: Etagen" (speichert, kein neuer Plan). Zimmer geben: /duty-manager -> Zimmermädchen-Listen -> Kraft aufklappen -> "Zuteilung im Grundriss ändern →" (/floor-plan) -> Tab "Liste je Zimmermädchen" -> Zimmer antippen -> Knopf mit Namen (POST /api/rooms/bulk-assign). `api GET /api/notifications` = Liste aller Meldungen (max 50), `inbox` nur Neues.

## Tag 2 Notizen
- 06:30: `drop` mit 5 absoluten/relativen PDF-Pfaden hintereinander in einem Aufruf klappt; `tap "Listen übernehmen"` macht Apply x5 + Merge automatisch (~15 s), Antwort schon mit allen Aufrufen. Gestrige Listen stehen vorher als „Veraltet“ da, werden beim neuen Drop ersetzt.
- Auswertung: `api GET /api/planung/house --speichern f` + node-Skript (floors[].tiles[].number/kind/vip/laundry/openTraces); `api GET /api/rooms --speichern f`; `api GET /api/day-numbers`.
- Neuer Tag: Zuteilungen von gestern weg (0 von 123), Gastnamen nach Import wieder da (Detail `/api/rooms/<id>/detail`).

## Feedback Tag 2
- Arbeiten würde ich gern damit: Morgens (Import, Plan bestätigt 07:31) top; abends bin ich blind für das, was den Tag gekostet hat.
- Größter Ärger: Als Duty Manager erfahre ich von VIP 523 (4 h Verzug), Krankmeldung Grace und 5 Frühabreisen nichts; Meldungsliste = 50 Stück, nichts „dringend“, `inbox` leer.
- Übergabe liegt versteckt unter /supervisor/handover (kein DM-Menüpunkt), ist englisch bei deutscher App, zählt 146 statt 145 Zimmer und lässt Krank/VIP/Frühabreisen weg; 326/430 stehen nur als Rohnotiz.
- Startseite: „Offen 0“ obwohl 2 Zimmer ungereinigt (Offen = unzugeteilt); keine Zahl „freigegeben“; Anreisen 35 vs. morgens 37 ohne Erklärung.
- Zeit gespart: Listenimport + Zahlenabgleich, Live-Listen je Kraft mit Zimmer und Credits.
- Wünsche: (1) DM-Meldung „Gast wartet > 30 min / VIP-Zimmer nicht bereit“; (2) Krankmeldung und Frühabreise als DM-Meldung + in die Übergabe; (3) Übergabe in App-Sprache, im DM-Menü, mit offenen Punkten (Umzug 430→326); (4) Fairness-Ansicht je Kraft: Zimmer, Credits, Minuten, Vortag, Krankstunden.
- Angst: Notiz mit Freitext/Mitarbeiternamen wandert unkontrolliert in die Übergabe; veraltete Umverteilungsvorschläge könnten versehentlich bestätigt werden.

## Tag 3 Notizen
- 06:30: Drop + "Listen übernehmen" wie Tag 2 (gestrige Listen waren schon weg, kein "Veraltet"). Danach Auswertung: `api GET /api/planung/house|day-numbers|rooms --speichern`; `rooms.json` = {rooms:[…]} (credit, isAntiAllergic, status). Suiten = Credit >= 1,5 bei Abreise/Turn. `api GET /api/planung/team` zeigt `selected` (Vorauswahl vom Vortag, Krank-Status nicht sichtbar). Vorzeitig Abgereiste: Zimmer EMPTY/INSPECTED, kein needsReview-Hinweis.

## Feedback Tag 3 (nachgetragen Tag 4, 06:30)
- Rueckblick in der App: Meldungsliste (50) vom 18.11. = 62x/23x Routine (ROOM_RELEASED, HOUSEMAN_TASK_DONE ...), dazu je 1-3 RELEASE_QUEUE_BACKLOG/ETA_AT_RISK; keine Meldung zu den 2-3 Krankmeldungen, zu "Personal reicht nicht (5 statt 8)" oder zu wachsendem Rueckstand. Nicht "dringend".
- Uebergabe (/supervisor/handover, englisch) steht heute frueh noch auf Stand gestern: 106/143 freigegeben (74 %), 26 nicht begonnen, 3 in Arbeit, 8 warten auf Pruefung, ETA-Risiko 524/218/401 - ohne Hinweis "Stand von gestern 16:30". Die Zahlen sind richtig, aber erst NACH dem Tag lesbar; wer am 18.11. ab 07:30 nicht hinsah, erfuhr nichts.
- Antwort: Nein - der DM haette von der App nicht rechtzeitig erfahren, dass der Tag kippt. Es fehlt eine DM-Warnung "Fortschritt liegt hinter Plan" (z. B. 10:00 weniger als 30 % fertig bei 85 Zimmern/4 Kraeften) und "Krankmeldung/Personal reicht nicht" als Meldung an den DM.
- Wunsch: Tagesfortschritt-Kachel mit Soll/Ist je Stunde im DM-Haus und eine kritische Meldung, sobald Ist < Soll um mehr als 2 Stunden Arbeit; Uebergabe nach 16:30 mit "offene Zimmer fuer morgen" (26 DIRTY) in deutscher App-Sprache.

## Feedback Tag 4 (nachgetragen Tag 5, 06:20)
- Ruhiger Tag: Vorschlag war gut auf 8 Kraefte verteilt, 3 Handzuteilungen blieben nach dem Bestaetigen (vor 08:00) erhalten - damit arbeite ich gern.
- Groesster Aerger: morgens standen 26 nie gereinigte Zimmer (gestrige Abreisen) als "sauber" (INSPECTED) auf dem Board, ohne Warnung; im Plan (70 Zimmer) tauchen sie nicht auf, und in den Tageszahlen fehlen sie ebenfalls.
- Zeitschaetzung im Bestaetigungsdialog (Maria 12:24 h bei 11 Zimmern, OVER_SHIFT x6, zugleich "Mehr Kraefte als noetig") widerspricht sich; schwer nachvollziehbar.
- Angst: ein Gast wurde versehentlich ausgecheckt - es gibt kein Rueckgaengig; im Hotel waere das ein Fehler mit Folgen (Zimmer neu vergeben, Gast steht ohne Zimmer da).
- Wunsch: Warnung "N Zimmer seit gestern nicht gereinigt" beim Morgen-Import + eigene Kachel in den Tageszahlen; "Auschecken rueckgaengig" fuer FO/Supervisor mit Protokoll.
- Heute frueh (Uebergabe, englisch): Stand 06:20 = 70 von 143 freigegeben (49 %), 19 warten auf Pruefung, 3 OOO (322, 334, 426) - das ist Stand von gestern Abend ohne Hinweis darauf; heute noch keine Listen eingelesen.

## Feedback Tag 5 (Morgen)
- Auf 322 (Anreise 18:25, ausser Betrieb) und 426 (Bleiber, nicht im Service) hat mich die App nirgends hingewiesen; im Vorschlag fehlten beide, 0 Hinweise. Nur durch Zahlenvergleich (57 statt 58) gemerkt - hier fehlt eine DM-Warnung "Zimmer mit Gast ist gesperrt".
- Fehl-Uploads: Erkennen und Sperren klappt, aber "Zeile ohne zwei Datumswerte" (x48) und "Pflichtspalte room" sagen nicht, welche Spalte fehlt. Vortag-Arrivals liessen sich uebernehmen und verloren danach die Kennzeichnung "Veraltet".
- Wieder in Betrieb setzen geht nur versteckt (Service-Uebersicht -> Zimmer -> "Auf Unrein setzen"), nicht in der Zimmersuche. Beim erneuten Oeffnen von /planung geht der Entwurf samt Handzuteilung verloren (Plan erstellen = neu) - ich musste 229 -> Maria wiederholen.
- Bestaetigt 07:30 (vor 08:00); 229 Maria, 322 Petra, 426 Aylin blieben erhalten. Dialog weiter widerspruechlich (6 Kraefte "nicht vor Schichtende fertig" bei 8-9 Zimmern, zugleich "mehr Kraefte als noetig").

## Feedback Tag 5
- Abends (16:30) ist das Haus fertig (57/57, 139 von 141 freigegeben), aber ich habe keinen Platz, an dem ich "alles Wichtige des Tages" in 30 Sekunden lese: Meldungsglocke = 50 Routine-Zeilen, juengste 13:11, Krankmeldung Lucia/Rush/Sperren schon herausgefallen; `inbox` leer.
- Groesster Aerger: 424, 517, 334 (gesperrt) stehen nirgends auf Start, Board oder Grundriss - nur als Zahl in der englischen Uebergabe oder per Zimmersuche; 320 ist trotz erledigtem Mangel bis 17:00 gesperrt, Gast im Zimmer.
- Zahlen widersprechen sich: Start "Gereinigt 57 von 57" (inkl. 2 nicht abgenommene) vs Board 139/141 vs Uebergabe 140/142; Start "Offene Defekte 0" vs Board "Mängel 7"; Etage 3 "29 von 31" vs Liste "19 von 19".
- Uebergabe: englisch, Kopfzeile "nothing outstanding" trotz 4 Sperren; ohne Krankmeldung, Zimmerwechsel 315->219, Rush; Freitext-Notiz (122, 1000+ Zeichen) wird 1:1 uebernommen.
- Zeit gespart: Zimmersuche (Nummer -> Detail mit Sperrdauer und Technik-Notiz), Board-Kachel "Heute nicht gereinigt" mit Name der Kraft, Import-Seite am Tagesende sauber (alle 5 Stand heute).
- Wuensche: (1) Kachel "Gesperrte Zimmer" mit Grund, Dauer, Gast drin ja/nein und Knopf "Wieder in Betrieb"; (2) Uebergabe deutsch, im DM-Menue, mit Krank, Wechsel, Rush, Sperren; (3) EINE Zahlenbasis ("freigegeben von verkaufbar") ueberall; (4) Meldungsliste nach Rolle gefiltert, "wichtig" oben; (5) Importverlauf (wer/wann/Datei, Vortag/Duplikat vermerkt).
- Angst: ein Fruehdienst, der morgens nur die englische "House complete"-Zeile liest und die vier gesperrten Zimmer samt Krankmeldung uebersieht.

## Gesamt-Feedback Woche (Duty Manager)
- Gern damit arbeiten? Ja, mit Vorbehalt: Morgens (Import, Vorschlag, Plan vor 08:00 bestaetigt, Handzuteilungen bleiben) ist es stark; ab 08:00 bin ich als DM fast blind, abends noch mehr.
- Aerger 1: Meldungen - an allen Tagen dasselbe: Routine (Hausmann, Ausgecheckt) ohne Prioritaet, Deckel 50; Krankmeldung, Rush, Sperren, Personal-Engpass erreichen den DM nicht gezielt (kein Ton, `inbox` leer).
- Aerger 2: Uebergabe unter /supervisor/handover, englisch, ohne DM-Menuepunkt, laesst Krank/Wechsel/Rush/VIP weg und meldet "nothing outstanding" trotz offener Punkte.
- Aerger 3: Zahlen und Sperren - Start/Board/Grundriss rechnen je anders (Offen, Defekte, gereinigt vs freigegeben); gesperrte Zimmer und Zimmer mit Gast in gesperrtem Zimmer (322/426/320) bleiben unsichtbar; Wiederinbetriebnahme versteckt.
- Zeit gespart: Listenimport (5 PDF in ~15 s, Fehl-Uploads gesperrt), Vorschlag mit Credits je Kraft, Handzuteilung in 2 Tipps, Zimmersuche.
- Wunsch 1: DM-Meldung "Fortschritt hinter Plan" und "Krankmeldung/Personal reicht nicht" mit Ton.
- Wunsch 2: Kachel "Gesperrte Zimmer / Gast im gesperrten Zimmer" mit Knopf "Wieder in Betrieb".
- Wunsch 3: Uebergabe auf Deutsch im DM-Menue, mit offenen Punkten fuer morgen.
- Wunsch 4: Warnung "N Zimmer seit gestern nicht gereinigt" beim Import + "Auschecken rueckgaengig" mit Protokoll.
- Wunsch 5: Entwurf samt Handzuteilung bleibt beim Verlassen erhalten, eine einheitliche Zahlenbasis, Importverlauf.
- Angst: Gast versehentlich ausgecheckt ohne Rueckgaengig; Freitext/Mitarbeiternamen wandern in die Uebergabe; Vortagsliste verliert nach Uebernehmen das "Veraltet" und wird unbemerkt Grundlage.
