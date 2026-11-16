# Wissen empfang (Felix Ott fo / Claire Dubois concierge)

- FO startet auf /front-office: Kacheln, Liste Anreisen (Filter Alle/VIP/Zimmer nicht frei), Suchfeld "Zimmer suchen…" (Eingabefeld, per fill).
- Anreise antippen = Fenster: Zeit, VIP, Früh, "Jetzt benötigt" (= Rush), Speichern, Einchecken, "Zimmer NNN öffnen".
- Abreisen: weiter unten auf /front-office, Block "ABREISEN HEUTE: 40 …": je Zimmer Knopf "Gast ausgecheckt" + Feld Late Check-out + "Late Check-out speichern". Mit Suchfeld auf ein Zimmer filtern, dann `look --suche <nr>` für die Knopfnummer.
- FO-Zimmerfenster (Zimmer NNN öffnen) hat KEIN Check-out. Grundriss /floor-plan: Antippen öffnet bei FO nichts.
- Concierge: /concierge, Knopf "Gast-Ausflug erfassen" (Zimmer, Gast optional, Weg ab, Zurück um, Notiz).
- api: concierge verboten: status (403), checkout [front_office, supervisor], arrivals PATCH [front_office, supervisor], late-checkout [front_office], assign [supervisor], /api/uploads (nur Technik/Supervisor/DM). GET /api/excursions existiert.
- FO-Raum-ID 105: cmwgo9rx8000m09rw5fh1cdsz; Arrival 324: cmwgowkt5012h09bcic2wvl27.
- Schreibende api-Rechtetests (FO) wurden vom Auto-Klassifizierer blockiert; nur UI nutzen oder vorher freigeben lassen.
- Zwei-Tipp: 'tap N' dann sofort 'tap N' im selben Befehl (Zeitfenster kurz). Checkout-Zeile -> '✓ Ausgecheckt' am Listenende. Late C/O: Zeitfeld fill, dann speichern 2x tippen.
- Concierge-Chat: /chat -> + Neue Direktnachricht -> Person; nur DM (kein HK, kein Abteilungskanal). Status ✓ Zugestellt.
- Knopfnummern im Abreisen-Block verschieben sich nach jeder Aktion/Reload: vor tap2 immer neu `look --mehr` und Nummer ablesen (sonst falsche Zeile: Late C/O landete bei 531 statt 534). Zeile "Late Check-out NN:NN" = gesetzt, Knopf "Late Check-out entfernen" bei Handeingabe. Late C/O entfernen per api PATCH …/late-checkout {"time":null}.
- Schnellsuche: Treffer-Knopf öffnet Zimmerfenster; Fenstertitel prüfen, bevor Notiz gesendet wird. In Zimmerfenster: Notizfeld = Nr 1, "Senden" per Text tippen.
- FO hat KEINE Zimmerwechsel-Funktion; Weg = Notiz am Zimmer (geht an HK) + Chat an Supervisor.
- Concierge sieht Mängel (Text) in /api/rooms, Foto-Pfad null.
- Tag 2 08:00: /front-office zeigt Kachel Anreisen 37/VIP 10, Liste mit Uhrzeit je Anreise (VIP Etage 5 sichtbar).
- Tag 2: Check-out-Zeilen: Knopfnummern aus `look --mehr` (nicht `--suche`, dessen Nr. ist global); Reihenfolge der Zeilen: 223, 319, 321, ... je 3 Elemente (Ausgecheckt, Zeitfeld, Speichern). api POST /api/rooms/<id>/checkout, Raum-IDs aus api GET /api/rooms --speichern. In while-read Schleife letzte Zeile ohne Zeilenumbruch wird übersprungen. Chat: /chat, Zeile Person antippen, Textfeld Nr 16, Senden Nr 17. Einchecken: Anreise antippen, tap2 "Einchecken".

## Feedback Tag 2 (Vormittag) - FO
- Check-outs über die Oberfläche (31 Stück je Welle) sind zu mühsam, Nummern springen; ich bräuchte Mehrfachauswahl "Ausgecheckt".
- Kein Konfliktwarnsignal Late Check-out vs. VIP-Anreise (523, 532); das erfahre ich nur zufällig per Chat.
- Wunsch: Warnhinweis beim Eintragen eines Late Check-outs, wenn eine Anreise vor dieser Zeit ansteht.
- Angst: Zimmer 523 zeigt "freigegeben", obwohl der Gast noch drin ist; ich würde den VIP einchecken.

## Feedback Tag 2 (Vormittag) - Concierge
- Heute Vormittag keine Aufgabe, nichts Neues getestet; Ausflug 202 steht für 13:00 an.

## Feedback Tag 2 (ganzer Tag) - FO
- Würde ungern so arbeiten: Spitzentag mit 62 Check-outs per Einzeltipp ist zu mühsam, Knopfnummern springen nach jeder Aktion.
- Größter Ärger: Vorzeitige Abreise eines Bleibers (126, 127, 424, 429, 525) lässt sich über die Oberfläche nicht eintragen (kein Knopf im Zimmerfenster, nicht im Abreisen-Block). Zimmerwechsel (430→326) nur per Notiz + Chat, Gast bleibt in 430.
- Größte Falle: 523 und 532 standen "freigegeben", obwohl der Vorgast (Late C/O 15:00 bzw. 14:00) noch drin war; Einchecken war möglich, keine Warnung.
- Zeit gespart: Anreise-Liste mit Uhrzeit/VIP, Rush "Jetzt benötigt" in 2 Tipps, Schnellsuche.
- Wunsch: Mehrfachauswahl "Ausgecheckt"; Check-out auch für Bleiber (mit Rückfrage); Warnung bei Late C/O vor einer Anreise; "Zimmer noch nicht frei" mit voraussichtlicher Zeit; Zimmerwechsel-Funktion.
- Angst: VIP in ein belegtes Zimmer einchecken; Vorgast-Anruf-Ergebnis nirgends eintragbar.

## Feedback Tag 2 (ganzer Tag) - Concierge
- Ausflug erfassen ist schnell (ein Fenster, 5 Felder), Liste zeigt Phase "Geplant/Außer Haus".
- Ärger: Housekeeping nicht direkt erreichbar (Chat nur Einzelpersonen: Supervisoren, DM, Technik, FO, Hausmann; kein Abteilungskanal).
- Wunsch: Reinigungsstand des Zimmers direkt in der Ausflugszeile, Hinweis an HK "Gast außer Haus bis 18:00".
- Angst: Ausflug nicht bearbeitbar/löschbar bei Planänderung.
- Tag 3 08:00: FO zeigt keine Markierung fuer Fruehabreiser (126/127/424/429/525); Status nur per api GET /api/rooms?q=<Nr>. Kachel "Zimmer bereit 0/26" widerspricht Zeilen "Gereinigt - wird geprueft".

## Feedback Tag 3 (Vormittag) - FO
- 31 Check-outs wieder einzeln; Zeilenposition der Knoepfe nur ueber Rechnen aus look --mehr zu finden. Wunsch: Mehrfachauswahl "Ausgecheckt".
- Aergernis: Rush/Fruehanreise 337 meldet nichts ans Housekeeping, 337 hatte keine Kraft; 208 Anreise 14:45 vor Vorgast-Late-C/O 15:00 ohne Warnung.
- Gast-DND kann das FO nicht aufheben (403); bei Gast-Anruf muss ich den Supervisor bitten. Wunsch: "DND aufheben" fuer FO mit Rueckfrage.
- Angst: 126/127/424/429/525 (Fruehabreiser) im FO nicht markiert; Anreisenliste zeigt "Unbekannt ... Eingecheckt" Zeilen (524, 532).
## Feedback Tag 3 (Vormittag) - Concierge
- Vormittag keine Aufgabe; Ausflug 221 (14:00-18:00) steht an, Gast 221 hat Reinigung ab 13 Uhr gewuenscht (Konflikt Ausflug/Reinigung nicht sichtbar).
- Tag 3 12:05: Zimmer "Nicht im Service" belegt (323): FO-Zimmerfenster zeigt nur Status + HK + Notizfeld; keine Begründung, kein Angebot-Knopf. Realistisch: Notiz + Chat an Supervisor.

## Feedback Tag 3 - FO
- Würde ungern so arbeiten: Check-outs (31) wieder einzeln, Mehrfachauswahl fehlt; Zimmerwechsel nur Notiz + Chat.
- Größter Ärger: belegtes Zimmer "Nicht im Service" ohne Grund; Supervisor-Liste "heute nicht gereinigt" lag 51 min ungelesen (kein Pop-up beobachtet) und ist nach Stunden veraltet; Gäste informieren kann ich nur per Anruf.
- Zeit gespart: Schnellsuche mit Zimmerfenster, Rush/Late C/O in 2 Tipps.
- Wunsch: "DND aufheben" für FO; Früh-Markierung meldet ans HK; Mehrfach-Check-out; Zimmerwechsel; Hinweis "heute nicht gereinigt" je Zimmer im FO-Fenster mit Grund und Nachmittagszeit.
- Wunsch: Warnung Late C/O vs. Anreise; Markierung für Früh-Abreiser.
- Angst: VIP in ein ungeprüftes/belegtes Zimmer einchecken; Gäste mit falscher Reinigungszusage.

## Feedback Tag 3 - Concierge
- Ausflug erfassen schnell (5 Felder); Konflikt Ausflug vs. Reinigung (221: Reinigung ab 13, Ausflug 14-18) nicht sichtbar.
- Wunsch: Ausflug bearbeiten/löschen; Hinweis ans Housekeeping "Gast außer Haus bis 18:00".
- Angst: Ausflüge nicht korrigierbar.

## Feedback Tag 4 - FO
- Würde ungern so arbeiten: 26 Check-outs wieder einzeln; mit gefilterter Ansicht traf tap2 die falsche Zeile (518 statt 111) und der Fehl-Check-out lässt sich nicht zurücknehmen (kein Knopf, DELETE 405).
- Größter Ärger: kein "Check-out rückgängig"; Nummern aus look --suche sind global, nicht zeilenweise.
- Zeit gespart: Rush 205 in 3 Tipps, Anreise 102 sagt klar "Zimmer noch nicht freigegeben", Einchecken gesperrt.
- Wunsch: Mehrfach-Check-out; "Check-out zurücknehmen" mit Rückfrage; Rückfrage bei Check-out vor Abreisezeit; Warnung Late C/O vs. Anreise.
- Angst: versehentlicher Check-out eines Gastes, der noch im Zimmer ist (Housekeeping geht rein).

## Feedback Tag 4 - Concierge
- Ausflug 226 in 5 Feldern erfasst (13:30-17:30); weiter kein Bearbeiten/Löschen, Konflikt mit "Reinigung ab 13" nicht sichtbar.
- Wunsch: Hinweis ans HK "Gast außer Haus bis 17:30"; Ausflug änderbar.
- Angst: falscher Ausflug nicht korrigierbar.
- Tag 5: Abreisen-Block: erste Zeile = erstes Zimmer (102), Nr. aus `look --mehr`; Raum-ID gegen /api/rooms prüfen. Rush: Anreise antippen > Nr. 4 „Jetzt benötigt“ > tap2 Nr. 6 „Speichern“. Chat Supervisor: /chat, Datenschutzfenster „Verstanden“ (Nr. 1), Person, Textfeld Nr. 16, Senden Nr. 17.

## Gesamt-Feedback Woche - FO (Felix Ott)
- Note 4: Rush, Late C/O und Anreise-Liste sind schnell, aber der Tagesbetrieb hängt an Umwegen.
- Wünsche: (1) Mehrfachauswahl „Ausgecheckt“ mit Rückfrage, plus Check-out rückgängig; (2) echte Zimmerwechsel-Funktion mit Freigabe (heute nur Notiz+Chat, der Gast bleibt im alten Zimmer, 219 ohne Aufenthalt); (3) Warnung Late C/O vs. Anreise und Frühabreiser/Sperrgrund (322, 424, 517) im FO-Fenster.
- Angst: VIP in ein belegtes/ungeprüftes Zimmer einchecken; Fehl-Check-out (z. B. 301 war „geprüft“, ließ sich ohne Rückfrage auschecken).
- Gut: Anreise-Liste mit Uhrzeit/VIP, Rush in 3 Tipps, „Zimmer noch nicht freigegeben“ sperrt das Einchecken.

## Gesamt-Feedback Woche - Concierge (Claire Dubois)
- Note 3: Ausflug in 5 Feldern erfasst, schnell.
- Wünsche: (1) Ausflug bearbeiten/löschen; (2) Hinweis ans Housekeeping „Gast außer Haus bis 18:00“; (3) Reinigungsstand in der Ausflugszeile.
- Angst: falscher Ausflug nicht korrigierbar; Konflikt „Reinigung ab 13“ vs. Ausflug unsichtbar.
- Gut: Phasen (geplant/außer Haus), kaum Gastdaten sichtbar, Rechtegrenzen greifen (403).

## Feedback Tag 5 - FO / Concierge
- FO: Check-outs (16+) wieder einzeln; Rush und Late C/O gut. 431 steht „Ausgecheckt“, Zimmer aber noch belegt; 229/414 standen mit Gast drin „freigegeben“.
- FO: Zimmerwechsel 315→219 bis Schichtende nicht vollzogen, beide Zimmer in keiner Liste; 424/517 und abgelaufene Sperre 320 sehe ich nicht.
- Wunsch: Warnliste „gesperrte Zimmer + Grund“; Zimmerwechsel-Funktion. Angst: belegtes/gesperrtes Zimmer vergeben.
- Concierge: Ausflug weiter nicht änderbar; HK nicht erreichbar, Nachricht nur „Zugestellt“.

## Gesamt-Feedback Woche - Front Office (Felix Ott)
- Würde ungern so arbeiten, solange Check-outs einzeln laufen (bis 62 am Tag) und Nummern springen; Anreise-Liste, Rush und Late C/O sind schnell.
- Ärger: Check-out nicht rückgängig; „freigegeben“ bei belegtem Zimmer (523, 532, 229, 414); Zimmerwechsel nur Notiz+Chat und nie vollzogen; Frühabreiser und Sperren unsichtbar; Gast-DND nicht aufhebbar.
- Zeit gespart: Anreise-Liste mit Uhrzeit/VIP, Rush in 2-3 Tipps, Schnellsuche.
- Wünsche: Mehrfach-Check-out; Check-out zurücknehmen; Zimmerwechsel mit Freigabe; Warnung Late C/O vs. Anreise; Liste gesperrter Zimmer mit Grund; „DND aufheben“.
- Angst: VIP in belegtes/gesperrtes Zimmer einchecken; versehentlicher Check-out.

## Gesamt-Feedback Woche - Concierge (Claire Dubois)
- Ausflug erfassen gern: 5 Felder, schnell, Phasen sichtbar. Kaum Gastdaten, Rechtegrenzen greifen.
- Ärger: Ausflug nicht änderbar/löschbar; Housekeeping nicht direkt erreichbar, nur Einzel-Chat, kein „Gelesen“.
- Wünsche: Ausflug bearbeiten; automatischer Hinweis ans HK „Gast außer Haus“; Reinigungsstand in der Ausflugszeile.
- Angst: falscher Ausflug bleibt stehen; Konflikt Reinigung/Ausflug unsichtbar.
