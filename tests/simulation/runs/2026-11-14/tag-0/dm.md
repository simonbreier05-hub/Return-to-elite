# Tag 0 (So 15.11.2026) — Leitung (dm, Diana Maier) — Vorabend 16:00

| Uhrzeit | Person | Ziel | Tat | Erwartung (Regel) | Ergebnis | Bewertung |
|---|---|---|---|---|---|---|
| 16:00 | dm | Startseite | `open /` | Startseite DM | /duty-manager: "Für heute keine Listen eingelesen", Etagen ohne Supervisor 5; Hinweis "Zimmerliste Etage 5 ist rechnerische Schätzung" | ok |
| 16:01 | dm | Einstellungen finden | Tap "Einstellungen" (Menü oben) | Seite für DM | /settings, Abschnitt "Housekeeper (Zuteilungsvorschlag)" ganz unten nach vielen Feldern; Seite 177 Bedienelemente, lang | umständlich (kein Sprung/Anker zu Housekeeper-Tabelle, viel Scrollen) |
| 16:01 | dm | Maria Silva: Level 3, Etagen 1+2 (P5,P6) | choose Level 3 -> sofort gespeichert (PATCH hkLevel:3); fill "1,2" + Tap anderes Feld -> PATCH homeFloors [1,2] | gespeichert | 3 Schritte (Level, Etagen eintippen, wegtippen). Etagen-Feld speichert erst beim Verlassen des Feldes; Enter speichert NICHT | umständlich (Speichern bei Blur nicht erkennbar, kein "gespeichert"-Hinweis) |
| 16:02 | dm | Aylin Kaya: Level 2, Etagen 3+4 | Level/Typ bereits Vollzeit/2 (Standard); fill "3,4" + wegtippen | gespeichert | 2 Schritte, ok. Beim Wegtippen aus dem leeren Tagesziel-Feld schickt die App überflüssig `dailyTarget:null` | ok |
| 16:03 | dm | Joanna: Einschr. "keine Suiten" (P5) | Checkbox "Keine Suiten" -> PATCH hkRestrictions ["NO_SUITE"] | gespeichert | ok (Checkboxen ohne Beschriftung im Zugriffsnamen: nur "on") | umständlich (Checkbox-Namen nur "on", Tabelle ohne Zeilenbezug für Screenreader) |
| 16:03 | dm | Ingrid Hausmann inaktiv | Checkbox "Aktiv" aus -> PATCH hkActive:false | inaktiv | ok |
| 16:03 | dm | Fatima: Typ Azubi | choose "Azubi" -> PATCH hkType AZUBI | ok | ok |
| 16:03 | dm | Grace: Typ Springer | choose "Springer (extern)" -> PATCH hkType EXTERN | ok | ok. (erster API-Versuch mit "SPRINGER" -> 400 INVALID_INPUT; Wert heisst EXTERN) | ok |
| 16:04 | dm | Elena, Fatima, Joanna, Petra, Lucia, Sena (Rest) | per `api PATCH /api/housekeepers/<id>` abgekuerzt: Elena TEILZEIT+4,5; Fatima Etage 2; Joanna 4,5; Petra L1 + 2,3; Lucia L1 + 1; Sena L1 + 3 | gespeichert | alle 200 ok | ok |
| 16:05 | dm | Kontrolle ueber Oberflaeche | `reload`, Tabelle gelesen (Typ/Stufe/Etagen), plus `api GET /api/housekeepers` fuer Einschr./Aktiv | alles wie Drehbuch | Alle 10 Zeilen stimmen: Maria V/3/1,2; Aylin V/2/3,4; Petra V/1/2,3; Lucia V/1/1; Elena TZ/2/4,5; Fatima Azubi/2/2; Grace Extern/2/-; Joanna V/2/4,5 + NO_SUITE; Sena V/1/3; Ingrid inaktiv | ok |
| 16:05 | dm | Sena "nur Tag 3" | gesucht, wo man Einsatztage pflegt | Dienstplan | Keine Moeglichkeit in der Personal-Tabelle; Anwesenheit wird offenbar spaeter bei Mannschaftswahl gesetzt (offen) | offen / umständlich |
| 16:06 | dm | P5 Springer ohne Praeferenz | Grace Etagenfeld leer | ok | leer gespeichert, Platzhalter "bis zu 2 Etagen, z. B. 3,4" | ok |
| 16:06 | dm | P6 Level nur DM | Level-Auswahl in Einstellungen (nur DM) | ok | Seite sagt "Nur Duty Manager" | ok |
| 16:07 | dm | Einstellungswerte P1/P2/P4/P8 | Seite gelesen | siehe Wissensdatei | Minuten je Credit 40 (P1 ok fuer 1 Credit); Zimmer Vollzeit 10-11, Teilzeit 6-7, Azubi 6-7 (Soll Ziel 11/7: als Spanne, ok); Credit-Toleranz 1,5 (P2 ok); Max. Suiten je HK 2 (P4 ok); Suite ab Credit 1,5; Waesche alle 3 Naechte (P8 ok); Schichtlaenge 450; max Etagen 2; Krankmeldung-Vorschlag 0 (P11 ok). Credit-Stufen 1/1,5/1,75/2/3,5 und deren Minuten (60/70/80/140) sind in den Einstellungen NICHT einsehbar/einstellbar — nur "Minuten je Credit (Start-Schaetzung)" 40 | umständlich (P1 nicht pruefbar; Feldbeschriftungen im Dump ohne Zuordnung zu Zahlfeldern, Werte per Reihenfolge) |

Zusammenfassung: 10 Personen gepflegt (2 komplett per Oberflaeche in 3 bzw. 2 Schritten + Navigation; Rest per api), alles gespeichert und per Reload bestaetigt.
