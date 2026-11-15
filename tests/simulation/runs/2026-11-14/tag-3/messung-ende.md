# Messung Tag 3 (2026-11-18) — ende, Stand 2026-11-18 16:30:02
## Import: App vs. erwartung.json
- abreisen: App **38**, Soll 38 ✔
- turns: App **5**, Soll 5 ✔
- anreisen: App **26**, Soll 26 ✔
- bleiber: App **47**, Soll 47 ✔
- waeschewechsel: App **4**, Soll 4 ✔
- vip: App **18**, Soll – ✔
- lateCheckout: App **5**, Soll 4 ✖
- offeneTraces: App **83**, Soll 59 ✖
- Uploads: 06:30 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:30 DEPARTURES APPLIED (86 Zeilen, 1 Befunde) · 06:30 ARRIVALS APPLIED (26 Zeilen, 1 Befunde) · 06:30 INHOUSE APPLIED (73 Zeilen, 0 Befunde) · 06:30 TRACES APPLIED (59 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 1; bestätigt um **07:32** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 7
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 18 | 28.5 | 12 Abreise, 1 Turn, 5 Bleiber | 13 | 5/0 | 1,2,3,4,5 | 1,2 → 6 | 10 / 15.5 |
| Aylin Kaya | VOLLZEIT L2 (krank) | 0 | 0 |  | 0 | 0/0 |  | 3,4 → 0 | 0 / 0 |
| Petra Novak | VOLLZEIT L1 | 21 | 23 | 14 Bleiber, 6 Abreise, 1 Bleiber+Wäsche | 4 | 0/0 | 1,2,3,5 | 2,3 → 17 | 15 / 15 |
| Lucia Ferrari | VOLLZEIT L1 | 23 | 29 | 10 Abreise, 11 Bleiber, 1 Bleiber+Wäsche, 1 Turn | 9 | 0/0 | 1,2,3,4 | 1 → 12 | 14 / 15 |
| Elena Popescu | TEILZEIT L2 (krank) | 0 | 0 |  | 0 | 0/0 |  | 4,5 → 0 | 0 / 0 |
| Fatima Benali | AZUBI L2 (krank) | 0 | 0 |  | 0 | 0/0 |  | 2 → 0 | 0 / 0 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 23 | 25 | 2 Bleiber+Wäsche, 2 ohne Tagesplan, 11 Bleiber, 3 Turn, 5 Abreise | 4 | 10/2 | 1,2,3,4,5 | 4,5 → 15 | 15 / 15.5 |
| Sena Demir | VOLLZEIT L1 (krank) | 2 | 2 | 2 Bleiber | 0 | 0/0 | 1,4 | 3 → 0 | 1 / 1 |
| Grace Okafor | EXTERN L2 (krank) | 0 | 0 |  | 0 | 0/0 |  | – → – | 0 / 0 |
## P13 gleiche Kraft bei Bleibern
- 22 gleiche Kraft, 15 andere Kraft, 10 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 47 Bleibern)
## Stand
- zu reinigen 85: {"INSPECTED":45,"IN_PROGRESS":4,"DIRTY":26,"CLEAN":7,"OUT_OF_ORDER":1,"OUT_OF_SERVICE":2}; ohne Zuteilung: –
## Meldungen (Art · Stufe · Ziel)
- 23× ROOM_TASK · info · houseman
- 10× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 8× PLAN_CONFIRMED · info · Person
- 7× GUEST_REQUEST · info · supervisor
- 3× ROOM_CHANGED · warning · Person
- 9× ROOM_CHANGED · info · Person
- 23× HOUSEMAN_TASK_DONE · info · Person
- 11× ROOM_ASSIGNED · info · Person
- 11× ROOM_UNASSIGNED · info · Person
- 11× ROOM_MOVED · warning · Person
- 23× ROOM_RELEASED · info · front_office
- 2× ARRIVAL_PRIORITY · warning · Person
- 62× GUEST_CHECKED_OUT · warning · Person
- 2× ROOM_REWORK · warning · Person
- 1× DND_REMINDER · warning · Person
- 1× DND_REMINDER · warning · supervisor
- 1× WORK_ORDER · warning · engineering
- 1× EXCURSION · info · Person
- 1× ETA_AT_RISK · critical · supervisor
- 1× WORK_ORDER_RESOLVED · info · supervisor
- 1× DEFECT_FIXED · info · Person
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: import:applied 5, notification:new 212, roomtask:update 48, room:update 475, arrival:update 5 (**3 mit Gastnamen**), dayplan:updated 34, planning:floors 1, assignments:applied 2, trace:update 24, guestrequest:new 5, attendant:location 61, room:status 196, guestrequest:update 2, work:pause 2, note:new 3, workorder:update 4, excursion:update 1
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
