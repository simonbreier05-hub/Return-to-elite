# Messung Tag 4 (2026-11-19) — ende, Stand 2026-11-19 16:30:01
## Import: App vs. erwartung.json
- abreisen: App **30**, Soll 30 ✔
- turns: App **2**, Soll 2 ✔
- anreisen: App **15**, Soll 15 ✔
- bleiber: App **43**, Soll 43 ✔
- waeschewechsel: App **15**, Soll 15 ✔
- vip: App **17**, Soll – ✔
- lateCheckout: App **3**, Soll 2 ✖
- offeneTraces: App **85**, Soll 43 ✖
- Uploads: 06:31 ARRIVALS APPLIED (15 Zeilen, 1 Befunde) · 06:31 DEPARTURES APPLIED (57 Zeilen, 1 Befunde) · 06:31 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:31 INHOUSE APPLIED (58 Zeilen, 0 Befunde) · 06:31 TRACES APPLIED (43 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 1; bestätigt um **07:30** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 3
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 11 | 11 | 4 Bleiber+Wäsche, 3 Abreise, 1 Turn, 3 Bleiber | 0 | 3/1 | 1,2,3 | 1,2 → 9 | 6 / 6 |
| Aylin Kaya | VOLLZEIT L2 | 14 | 17 | 6 ohne Tagesplan, 4 Bleiber, 4 Abreise | 6 | 2/0 | 3,4,5 | 3,4 → 11 | 6 / 6.5 |
| Petra Novak | VOLLZEIT L1 | 16 | 17.75 | 5 Abreise, 2 Bleiber+Wäsche, 6 Bleiber, 3 ohne Tagesplan | 3 | 2/0 | 2,3,4 | 2,3 → 11 | 6 / 7.25 |
| Lucia Ferrari | VOLLZEIT L1 | 15 | 16 | 4 Abreise, 5 Bleiber, 3 Bleiber+Wäsche, 3 ohne Tagesplan | 2 | 0/0 | 1,2,4,5 | 1 → 5 | 6 / 7 |
| Elena Popescu | TEILZEIT L2 (krank) | 1 | 1 | 1 Bleiber+Wäsche | 0 | 0/0 | 3 | 4,5 → 0 | 1 / 1 |
| Fatima Benali | AZUBI L2 | 9 | 11.5 | 4 ohne Tagesplan, 3 Abreise, 2 Bleiber | 3 | 2/0 | 1,2,3 | 2 → 4 | 6 / 8 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 13 | 15.25 | 4 Bleiber, 3 Bleiber+Wäsche, 3 Abreise, 3 ohne Tagesplan | 3 | 3/0 | 3,4,5 | 4,5 → 11 | 6 / 7.5 |
| Sena Demir | VOLLZEIT L1 (krank) | 0 | 0 |  | 0 | 0/0 |  | 3 → 0 | 0 / 0 |
| Grace Okafor | EXTERN L2 | 17 | 20 | 3 Bleiber, 7 ohne Tagesplan, 4 Abreise, 1 Turn, 2 Bleiber+Wäsche | 6 | 3/1 | 1,2,5 | – → – | 5 / 6 |
## P13 gleiche Kraft bei Bleibern
- 18 gleiche Kraft, 7 andere Kraft, 18 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 43 Bleibern)
## Stand
- zu reinigen 73: {"DIRTY":34,"INSPECTED":23,"CLEAN":7,"IN_PROGRESS":6,"OUT_OF_ORDER":1,"OUT_OF_SERVICE":2}; ohne Zuteilung: 322,334,426
## Meldungen (Art · Stufe · Ziel)
- 2× ETA_AT_RISK · critical · supervisor
- 7× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 15× ROOM_TASK · info · houseman
- 11× PLAN_CONFIRMED · info · Person
- 5× GUEST_REQUEST · info · supervisor
- 5× ROOM_CHANGED · info · Person
- 2× ROOM_CHANGED · warning · Person
- 12× HOUSEMAN_TASK_DONE · info · Person
- 1× HOUSEMAN_TASK_REOPENED · info · Person
- 8× ROOM_ASSIGNED · info · Person
- 12× ROOM_UNASSIGNED · info · Person
- 7× ROOM_MOVED · warning · Person
- 15× ROOM_RELEASED · info · front_office
- 52× GUEST_CHECKED_OUT · warning · Person
- 1× ARRIVAL_PRIORITY · warning · Person
- 1× DND_REMINDER · warning · Person
- 1× DND_REMINDER · warning · supervisor
- 1× REDISTRIBUTION · warning · supervisor
- 1× EXCURSION · info · Person
- 1× WORK_ORDER · warning · engineering
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: notification:new 160, import:applied 5, roomtask:update 28, room:update 397, arrival:update 3 (**1 mit Gastnamen**), dayplan:updated 30, planning:floors 1, assignments:applied 2, trace:update 14, guestrequest:new 4, room:status 154, attendant:location 50, guestrequest:update 7, redistribution:new 1, excursion:update 1, work:pause 2, workorder:update 3, note:update 1
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
