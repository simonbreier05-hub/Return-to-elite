# Messung Tag 1 (2026-11-16) — ende, Stand 2026-11-16 16:30:07
## Import: App vs. erwartung.json
- abreisen: App **40**, Soll 40 ✔
- turns: App **18**, Soll 18 ✔
- anreisen: App **35**, Soll 35 ✔
- bleiber: App **88**, Soll 88 ✔
- waeschewechsel: App **30**, Soll 30 ✔
- vip: App **23**, Soll – ✔
- lateCheckout: App **4**, Soll 3 ✖
- offeneTraces: App **34**, Soll 54 ✖
- Uploads: 06:30 ARRIVALS APPLIED (35 Zeilen, 2 Befunde) · 06:30 DEPARTURES APPLIED (131 Zeilen, 2 Befunde) · 06:30 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:30 INHOUSE APPLIED (123 Zeilen, 1 Befunde) · 06:30 TRACES APPLIED (54 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 1; bestätigt um **07:30** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 1
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 21 | 27.5 | 6 Bleiber+Wäsche, 9 Bleiber, 3 Abreise, 3 Turn | 10 | 4/1 | 1,2 | 1,2 → 21 | 8 / 10.5 |
| Aylin Kaya | VOLLZEIT L2 | 18 | 23.75 | 10 Bleiber, 4 Bleiber+Wäsche, 3 Turn, 1 Abreise | 10 | 2/0 | 3,4,5 | 3,4 → 10 | 9 / 11.75 |
| Petra Novak | VOLLZEIT L1 | 19 | 19 | 4 Abreise, 4 Bleiber+Wäsche, 3 Turn, 8 Bleiber | 0 | 0/0 | 2,3,4 | 2,3 → 17 | 8 / 8 |
| Lucia Ferrari | VOLLZEIT L1 | 19 | 19.75 | 11 Bleiber, 3 Abreise, 4 Bleiber+Wäsche, 1 Turn | 1 | 1/1 | 1,2 | 1 → 9 | 10 / 10 |
| Elena Popescu | TEILZEIT L2 | 13 | 18 | 6 Bleiber, 2 Bleiber+Wäsche, 2 Turn, 3 Abreise | 9 | 1/0 | 1,4 | 4,5 → 5 | 9 / 12 |
| Fatima Benali | AZUBI L2 | 1 | 1.5 | 1 Bleiber | 1 | 0/0 | 1 | 2 → 0 | 1 / 1.5 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 15 | 15 | 3 Abreise, 3 Turn, 4 Bleiber+Wäsche, 5 Bleiber | 0 | 5/0 | 4,5 | 4,5 → 15 | 9 / 9 |
| Sena Demir | VOLLZEIT L1 | 6 | 6 | 3 Abreise, 2 Bleiber+Wäsche, 1 Turn | 0 | 4/0 | 3 | 3 → 6 | 2 / 2 |
| Grace Okafor | EXTERN L2 | 16 | 21 | 8 Bleiber, 2 Turn, 4 Bleiber+Wäsche, 2 Abreise | 6 | 3/0 | 3,5 | – → – | 6 / 9.5 |
## P13 gleiche Kraft bei Bleibern
- 0 gleiche Kraft, 0 andere Kraft, 88 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 88 Bleibern)
## Stand
- zu reinigen 128: {"INSPECTED":61,"DIRTY":66,"IN_PROGRESS":1}; ohne Zuteilung: –
## Meldungen (Art · Stufe · Ziel)
- 21× ROOM_TASK · info · houseman
- 9× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 2× FLOORS_ASSIGNED · info · Person
- 9× ROOM_ASSIGNED · info · Person
- 11× PLAN_CONFIRMED · info · Person
- 22× HOUSEMAN_TASK_DONE · info · Person
- 9× ROOM_UNASSIGNED · info · Person
- 32× ROOM_RELEASED · info · front_office
- 5× TASK_MESSAGE · warning · Person
- 2× ROOM_MOVED · warning · Person
- 5× GUEST_REQUEST · info · supervisor
- 2× ROOM_CHANGED · warning · Person
- 12× ROOM_CHANGED · info · Person
- 78× GUEST_CHECKED_OUT · warning · Person
- 3× ROOM_REWORK · warning · Person
- 1× ARRIVAL_PRIORITY · warning · Person
- 1× DND_REMINDER · warning · Person
- 1× DND_REMINDER · warning · supervisor
- 2× REDISTRIBUTION · warning · supervisor
- 2× WORK_ORDER · warning · engineering
- 1× EXCURSION · info · Person
- 2× WORK_ORDER_RESOLVED · info · supervisor
- 2× DEFECT_FIXED · info · Person
- 2× ETA_AT_RISK · warning · supervisor
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: import:applied 5, notification:new 246, roomtask:update 44, room:update 548, arrival:update 3 (**1 mit Gastnamen**), dayplan:updated 46, user:floors 2, planning:floors 1, assignments:applied 4, trace:update 23, attendant:location 66, room:status 214, note:new 6, guestrequest:new 4, work:pause 6, redistribution:new 2, workorder:update 8, guestrequest:update 1, excursion:update 1, note:update 1
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
