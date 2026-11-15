# Messung Tag 2 (2026-11-17) — ende, Stand 2026-11-17 16:30:00
## Import: App vs. erwartung.json
- abreisen: App **70**, Soll 70 ✔
- turns: App **15**, Soll 15 ✔
- anreisen: App **37**, Soll 37 ✔
- bleiber: App **53**, Soll 53 ✔
- waeschewechsel: App **13**, Soll 13 ✔
- vip: App **26**, Soll – ✔
- lateCheckout: App **5**, Soll 3 ✖
- offeneTraces: App **71**, Soll 70 ✖
- Uploads: 06:30 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:30 DEPARTURES APPLIED (130 Zeilen, 1 Befunde) · 06:30 ARRIVALS APPLIED (37 Zeilen, 1 Befunde) · 06:30 INHOUSE APPLIED (90 Zeilen, 0 Befunde) · 06:30 TRACES APPLIED (70 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 1; bestätigt um **07:31** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 3
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 19 | 26.75 | 7 Bleiber, 8 Abreise, 3 Bleiber+Wäsche, 1 Turn | 9 | 4/0 | 1,2,3 | 1,2 → 12 | 19 / 26.75 |
| Aylin Kaya | VOLLZEIT L2 | 20 | 25.75 | 6 Bleiber, 11 Abreise, 2 Turn, 1 Bleiber+Wäsche | 10 | 2/0 | 3,4,5 | 3,4 → 16 | 20 / 25.75 |
| Petra Novak | VOLLZEIT L1 | 19 | 19.75 | 8 Bleiber, 9 Abreise, 2 Bleiber+Wäsche | 1 | 1/0 | 1,2,3,5 | 2,3 → 11 | 19 / 19.75 |
| Lucia Ferrari | VOLLZEIT L1 | 17 | 17 | 2 Bleiber+Wäsche, 8 Abreise, 6 Bleiber, 1 Turn | 0 | 0/0 | 1,2 | 1 → 10 | 17 / 17 |
| Elena Popescu | TEILZEIT L2 | 14 | 18.5 | 6 Turn, 3 Bleiber, 4 Abreise, 1 Bleiber+Wäsche | 8 | 5/0 | 1,4,5 | 4,5 → 10 | 14 / 18.5 |
| Fatima Benali | AZUBI L2 | 16 | 17 | 6 Bleiber, 7 Abreise, 1 Turn, 2 Bleiber+Wäsche | 2 | 5/2 | 1,2,5 | 2 → 6 | 16 / 17 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 17 | 17.5 | 4 Bleiber, 8 Abreise, 4 Turn, 1 Bleiber+Wäsche | 1 | 7/0 | 3,4,5 | 4,5 → 15 | 17 / 17.5 |
| Sena Demir | VOLLZEIT L1 (krank) | 0 | 0 |  | 0 | 0/0 |  | 3 → 0 | 0 / 0 |
| Grace Okafor | EXTERN L2 (krank) | 1 | 1.5 | 1 Bleiber+Wäsche | 1 | 0/0 | 1 | – → – | 1 / 1.5 |
## P13 gleiche Kraft bei Bleibern
- 17 gleiche Kraft, 10 andere Kraft, 26 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 53 Bleibern)
## Stand
- zu reinigen 123: {"INSPECTED":119,"DIRTY":2,"CLEAN":2}; ohne Zuteilung: –
## Meldungen (Art · Stufe · Ziel)
- 3× ETA_AT_RISK · critical · supervisor
- 28× ROOM_TASK · info · houseman
- 11× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 11× PLAN_CONFIRMED · info · Person
- 4× GUEST_REQUEST · info · supervisor
- 2× ROOM_CHANGED · warning · Person
- 14× ROOM_CHANGED · info · Person
- 7× ROOM_ASSIGNED · info · Person
- 7× ROOM_UNASSIGNED · info · Person
- 28× HOUSEMAN_TASK_DONE · info · Person
- 5× ROOM_MOVED · warning · Person
- 38× ROOM_RELEASED · info · front_office
- 128× GUEST_CHECKED_OUT · warning · Person
- 1× ARRIVAL_PRIORITY · warning · Person
- 2× ROOM_REWORK · warning · Person
- 2× ETA_AT_RISK · warning · supervisor
- 1× DND_REMINDER · warning · Person
- 1× DND_REMINDER · warning · supervisor
- 3× REDISTRIBUTION · warning · supervisor
- 1× WORK_ORDER · warning · engineering
- 1× EXCURSION · info · Person
- 1× WORK_ORDER_RESOLVED · info · supervisor
- 1× DEFECT_FIXED · info · Person
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: notification:new 307, import:applied 5, roomtask:update 56, room:update 707, arrival:update 5 (**3 mit Gastnamen**), dayplan:updated 68, planning:floors 1, assignments:applied 2, trace:update 35, attendant:location 130, room:status 418, guestrequest:new 3, note:update 2, guestrequest:update 3, work:pause 2, redistribution:new 3, workorder:update 4, excursion:update 1, note:new 3
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
