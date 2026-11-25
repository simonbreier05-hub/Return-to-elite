# Simulation v3 – Block A, Tag 1 (Mo 07.12.2026, ruhig)

Simon = Duty Manager, plant selbst. Preview. Uhr: Planung 1:1, ab Planbestätigung 1:3; bei jeder Simon-Karte pausiert, bis Simon w tippt.

## Schichten
- DM (Simon): ab 07:00. Ziel: Listen raus bis 08:30.
- Housekeeper Vollzeit + Supervisor: 09:00 Teammeeting, Ende 17:30, 30 Min Pause.
- Trainee Tim: 09:00–13:00, keine Pause.

## Housekeeper (7)
| Name | Level | Pause |
|---|---|---|
| Anna | 3 | 12:00–12:30 |
| Maria | 2 | (krank ab 07:40) |
| Petra | 3 | 12:30–13:00 |
| Lucia | 2 | 12:30–13:00 (vergisst Pausenende) |
| Sofia | 2 | 12:00–12:30 |
| Jana | 1 | 13:00–13:30 |
| Tim | Trainee | – |

## ZIMMERZEITEN (Minuten = Grundwert × Credit)
Grundwert Abreise 45, Bleiber 25.
| Kategorie | Credit | Abreise | Bleiber |
|---|---|---|---|
| Standard/Deluxe | 1 | 45 | 25 |
| Junior Suite | 1,5 | 68 | 38 |
| Suite | 1,75 | 79 | 44 |
| Deluxe Suite | 2 | 90 | 50 |
| Präsidentensuite | 3,5 | 158 | 88 |
Zuschläge: Wäschewechsel +10, VIP +15, Allergiker +10, Weg 2, Etagenwechsel 5.
Faktor: Level 2–3 = 100 %, Level 1 = 125 %, Trainee = 140 %. Streuung ±20 % je Zimmer (jeder Gast hinterlässt das Zimmer anders).

## Kapazität (Prüfrechnung)
Bedarf ca. 2.675 Min. Kapazität mit 7 HK ca. 2.955 Min (+280). Nach Marias Ausfall ca. 2.475 Min (−200, ~8 Bleiber) → DM muss reagieren.

## Ablauf (Sim-Zeit)
| Zeit | Ereignis | Simon-Karte |
|---|---|---|
| 07:00 | 5 PDFs bereit → Tagesplan erstellen. Stoppuhr Start | Karte 1 |
| 07:40 | Anruf: Maria (L2) krank → eintragen, umverteilen | Karte 2 |
| ≤08:30 | Plan bestätigt → Listen live, Stoppuhr Stopp, Uhr 1:3 | – |
| 09:00 | Schichtbeginn; Teammeeting: Überblick 1–5, deine Ansage? | Karte 3 |
| 09:30 | Gast 214: DND | |
| 10:15 | HK meldet Mangel (Dusche tropft) → Techniker | |
| 10:45 | FO ruft an: VIP Suite kommt 11:30 statt 15:00, Zimmer ungereinigt | Karte 4 |
| 11:00 | FO trägt Late Check-out bis 14:00 von Hand ein | |
| 11:30 | VIP ist da – Zimmer fertig? Rechtzeitig gesehen? | Karte 5 |
| 12:00–13:30 | gestaffelte Pausen; Lucia vergisst Pausenende | |
| 12:30 | Supervisor-Agent lehnt eine Abnahme ab | |
| 13:00 | Tim Schichtende (offene Zimmer?); Gast: Reinigung „ab 13 Uhr“ | |
| 14:00 | Check-ins beginnen | |
| 16:30 | Restzimmer vs. Restzeit – was tust du? | Karte 6 |
| 17:30 | Tagesabschluss: Noten 1–5 (Planung, Überblick, Meldungen, Tempo, Vertrauen in Vorschlag), Top-3-Reibungen; Zustand für Tag 2 sichern | Karte 7 |
Check-outs verteilt 07:30–12:00, Spitze 10–12.

## Simon-Karten
SIMON-KARTE n · Mo 07.12. hh:mm · Uhr pausiert
Situation: … / Deine Aufgabe in der App: … / Wenn fertig: w
Befehle: w weiter · p Pause · F <Text> Fehler · R1–R3 <Text> Reibung (3 = stark) · I <Text> Idee · ? Status

## Messwerte
1 Planungsdauer Upload→Bestätigung (heute ca. 1:30 h Papier) · 2 Listen raus um (Ziel 08:30) · 3 Reaktionszeit je Meldung, verpasste Meldungen · 4 Credit-Spanne Vollzeit (±1,5), Level-1-Regel · 5 VIP rechtzeitig · 6 offene Zimmer 17:30 · 7 Pausen korrekt / vergessenes Pausenende erkannt · 8 alle 5 Listen erkannt · 9 Befunde je Schwere

---

## Anhang (Regie, 25.11.2026) – nicht Teil des Drehbuchs oben

Besetzung auf Preview (Simon OK 25.11.): Nutzer lassen sich in der App nicht anlegen (Befund), daher spielen vorhandene Seed-Nutzer die Rollen. Level/Arbeitsmodell werden in Schritt 3 vom DM über `PATCH /api/housekeepers/[id]` gesetzt.

| Drehbuch | Preview-Nutzer | Anpassung |
|---|---|---|
| Anna L3 | Aylin Kaya | – |
| Maria L2 | Maria Silva | L3 → L2 |
| Petra L3 | Petra Novak | L2 → L3, Teilzeit → Vollzeit |
| Lucia L2 | Lucia Ferrari | Teilzeit → Vollzeit |
| Sofia L2 | Sena Demir | Teilzeit → Vollzeit |
| Jana L1 | Elena Popescu | L2 → L1 |
| Tim Trainee | Joanna Kowalska | – (Azubi) |
| Supervisor-Agent | Lukas Hoffmann | – |
| Hausmann / Techniker / FO | Hans Bauer / Erik Weber / Felix Ott | – |
| nicht im Dienst | Fatima Benali, Grace Okafor, Ingrid Hausmann | hkActive = false |

Zimmerzeiten des Runners: nach Drehbuch (45/25 + Zuschläge, Simon 25.11.). App rechnet live mit minutesPerCredit 25 und Bleiber-Faktor 0,5 → Abweichung ist Befund-Kandidat.
Login der Rollen: Schnell-Login `/api/auth/dev-login` (auf Preview aktiv), kein Passwort.
