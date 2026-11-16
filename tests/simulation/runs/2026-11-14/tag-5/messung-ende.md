# Messung Tag 5 (2026-11-20) — ende, Stand 2026-11-20 16:34:59
## Import: App vs. erwartung.json
- abreisen: App **20**, Soll 20 ✔
- turns: App **4**, Soll 4 ✔
- anreisen: App **30**, Soll 30 ✔
- bleiber: App **38**, Soll 38 ✔
- waeschewechsel: App **4**, Soll 4 ✔
- vip: App **12**, Soll – ✔
- lateCheckout: App **3**, Soll 2 ✖
- offeneTraces: App **99**, Soll 43 ✖
- Uploads: 06:22 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:22 DEPARTURES APPLIED (48 Zeilen, 1 Befunde) · 06:22 ARRIVALS APPLIED (30 Zeilen, 1 Befunde) · 06:22 TRACES APPLIED (43 Zeilen, 1 Befunde) · 06:23 INHOUSE APPLIED (68 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 3; bestätigt um **07:30** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 1
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 9 | 9 | 5 Bleiber, 2 Abreise, 1 Bleiber+Wäsche, 1 Turn | 0 | 2/1 | 1,2 | 1,2 → 9 | 9 / 9 |
| Aylin Kaya | VOLLZEIT L2 | 8 | 8 | 5 Bleiber, 1 Abreise, 1 Turn, 1 Bleiber+Wäsche | 0 | 2/0 | 3,4 | 3,4 → 8 | 8 / 8 |
| Petra Novak | VOLLZEIT L1 | 7 | 7 | 1 Bleiber+Wäsche, 1 Anreise, 3 Bleiber, 2 Abreise | 0 | 0/0 | 3,4 | 2,3 → 3 | 8 / 8 |
| Lucia Ferrari | VOLLZEIT L1 (krank) | 2 | 2 | 2 Bleiber | 0 | 0/0 | 1,2 | 1 → 1 | 2 / 2 |
| Elena Popescu | TEILZEIT L2 | 6 | 6 | 2 Abreise, 4 Bleiber | 0 | 0/0 | 3,5 | 4,5 → 3 | 6 / 6 |
| Fatima Benali | AZUBI L2 | 9 | 9 | 3 Abreise, 5 Bleiber, 1 Bleiber+Wäsche | 0 | 1/0 | 2,3 | 2 → 7 | 9 / 9 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 8 | 8 | 4 Bleiber, 1 Turn, 3 Abreise | 0 | 2/0 | 4,5 | 4,5 → 8 | 8 / 8 |
| Sena Demir | VOLLZEIT L1 (krank) | 0 | 0 |  | 0 | 0/0 |  | 3 → 0 | 0 / 0 |
| Grace Okafor | EXTERN L2 | 10 | 10 | 1 Turn, 6 Bleiber, 3 Abreise | 0 | 2/0 | 1,2,3 | – → – | 10 / 10 |
## P13 gleiche Kraft bei Bleibern
- 12 gleiche Kraft, 5 andere Kraft, 21 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 38 Bleibern)
## Stand
- zu reinigen 58: {"INSPECTED":55,"CLEAN":2,"OUT_OF_ORDER":1}; ohne Zuteilung: –
## Meldungen (Art · Stufe · Ziel)
- 6× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 18× ROOM_TASK · info · houseman
- 11× PLAN_CONFIRMED · info · Person
- 4× GUEST_REQUEST · info · supervisor
- 2× ROOM_CHANGED · warning · Person
- 8× ROOM_CHANGED · info · Person
- 38× GUEST_CHECKED_OUT · warning · Person
- 1× ARRIVAL_PRIORITY · warning · Person
- 2× REDISTRIBUTION · warning · supervisor
- 10× HOUSEMAN_TASK_DONE · info · Person
- 3× ROOM_ASSIGNED · info · Person
- 3× ROOM_UNASSIGNED · info · Person
- 3× ROOM_MOVED · warning · Person
- 30× ROOM_RELEASED · info · front_office
- 1× ETA_AT_RISK · warning · supervisor
- 1× DND_REMINDER · warning · Person
- 1× DND_REMINDER · warning · supervisor
- 1× WORK_ORDER · warning · engineering
- 2× TASK_MESSAGE · warning · Person
- 2× WORK_ORDER_RESOLVED · info · supervisor
- 2× DEFECT_FIXED · info · Person
- 1× EXCURSION · info · Person
- 2× ROOM_REWORK · warning · Person
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: notification:new 152, roomtask:update 29, room:update 407, room:status 215, import:applied 7, import:deleted 1, note:new 9, arrival:update 6 (**1 mit Gastnamen**), dayplan:updated 25, planning:floors 3, assignments:applied 2, trace:update 12, guestrequest:new 3, attendant:location 62, redistribution:new 2, workorder:update 5, work:pause 4, excursion:update 1, guestrequest:update 1
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
