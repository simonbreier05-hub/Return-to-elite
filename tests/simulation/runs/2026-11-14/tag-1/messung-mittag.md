# Messung Tag 1 (2026-11-16) — mittag, Stand 2026-11-16 11:16:35
## Import: App vs. erwartung.json
- abreisen: App **40**, Soll 40 ✔
- turns: App **18**, Soll 18 ✔
- anreisen: App **35**, Soll 35 ✔
- bleiber: App **88**, Soll 88 ✔
- waeschewechsel: App **30**, Soll 30 ✔
- vip: App **23**, Soll – ✔
- lateCheckout: App **4**, Soll 3 ✖
- offeneTraces: App **35**, Soll 54 ✖
- Uploads: 06:30 ARRIVALS APPLIED (35 Zeilen, 2 Befunde) · 06:30 DEPARTURES APPLIED (131 Zeilen, 2 Befunde) · 06:30 FORECAST APPLIED (14 Zeilen, 0 Befunde) · 06:30 INHOUSE APPLIED (123 Zeilen, 1 Befunde) · 06:30 TRACES APPLIED (54 Zeilen, 1 Befunde)
## Plan
- Vorschläge: 1; bestätigt um **07:30** (vor 08:00 ✔); Abweichungen Vorschlag→Plan: 1
- Warnungen: {}
## Je Kraft
| Kraft | Typ | Zimmer | Credits | Mischung | Suiten | VIP/Allerg. | Etagen | Präferenz → Treffer | fertig Zi./Cr. |
|---|---|---|---|---|---|---|---|---|---|
| Maria Silva | VOLLZEIT L3 | 21 | 27.5 | 6 Bleiber+Wäsche, 9 Bleiber, 3 Abreise, 3 Turn | 10 | 4/1 | 1,2 | 1,2 → 21 | 5 / 7 |
| Aylin Kaya | VOLLZEIT L2 | 21 | 26.75 | 10 Bleiber, 6 Bleiber+Wäsche, 2 Abreise, 3 Turn | 10 | 3/0 | 3,4,5 | 3,4 → 13 | 6 / 8.75 |
| Petra Novak | VOLLZEIT L1 | 19 | 19 | 4 Abreise, 4 Bleiber+Wäsche, 3 Turn, 8 Bleiber | 0 | 0/0 | 2,3,4 | 2,3 → 17 | 4 / 4 |
| Lucia Ferrari | VOLLZEIT L1 | 19 | 19.75 | 11 Bleiber, 3 Abreise, 4 Bleiber+Wäsche, 1 Turn | 1 | 1/1 | 1,2 | 1 → 9 | 6 / 6 |
| Elena Popescu | TEILZEIT L2 | 13 | 18 | 6 Bleiber, 2 Bleiber+Wäsche, 2 Turn, 3 Abreise | 9 | 1/0 | 1,4 | 4,5 → 5 | 5 / 7 |
| Fatima Benali | AZUBI L2 (krank) | 1 | 1.5 | 1 Bleiber | 1 | 0/0 | 1 | 2 → 0 | 1 / 1.5 |
| Joanna Kowalska | VOLLZEIT L2 NO_SUITE | 15 | 15 | 3 Abreise, 3 Turn, 4 Bleiber+Wäsche, 5 Bleiber | 0 | 5/0 | 4,5 | 4,5 → 15 | 5 / 5 |
| Sena Demir | VOLLZEIT L1 (krank) | 0 | 0 |  | 0 | 0/0 |  | 3 → 0 | 0 / 0 |
| Grace Okafor | EXTERN L2 | 19 | 24 | 8 Bleiber, 4 Abreise, 3 Turn, 4 Bleiber+Wäsche | 6 | 6/0 | 3,5 | – → – | 2 / 4.5 |
## P13 gleiche Kraft bei Bleibern
- 0 gleiche Kraft, 0 andere Kraft, 88 ohne Reinigung am Vortag, 0 Vortagskraft nicht im Dienst (von 88 Bleibern)
## Stand
- zu reinigen 128: {"INSPECTED":34,"DIRTY":86,"IN_PROGRESS":8}; ohne Zuteilung: –
## Meldungen (Art · Stufe · Ziel)
- 21× ROOM_TASK · info · houseman
- 7× RELEASE_QUEUE_BACKLOG · warning · supervisor
- 2× FLOORS_ASSIGNED · info · Person
- 8× ROOM_ASSIGNED · info · Person
- 11× PLAN_CONFIRMED · info · Person
- 20× HOUSEMAN_TASK_DONE · info · Person
- 7× ROOM_UNASSIGNED · info · Person
- 20× ROOM_RELEASED · info · front_office
- 3× TASK_MESSAGE · warning · Person
- 1× ROOM_MOVED · warning · Person
- 4× GUEST_REQUEST · info · supervisor
- 2× ROOM_CHANGED · warning · Person
- 4× ROOM_CHANGED · info · Person
- 72× GUEST_CHECKED_OUT · warning · Person
- 2× ROOM_REWORK · warning · Person
- 1× ARRIVAL_PRIORITY · warning · Person
## Datenschutz
- Server-Log: 0 Zeilen mit Gastnamen
- Live-Kanal ohne Anmeldung: import:applied 5, notification:new 195, roomtask:update 42, room:update 458, arrival:update 3 (**1 mit Gastnamen**), dayplan:updated 39, user:floors 2, planning:floors 1, assignments:applied 4, trace:update 20, attendant:location 44, room:status 133, note:new 2, guestrequest:new 4, work:pause 2
- Meldungen mit Gastnamen: 0; Logbuch-Einträge mit Gastnamen: 0
