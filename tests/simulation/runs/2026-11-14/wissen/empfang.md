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
