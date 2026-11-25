# Protokoll Tag 1 (Runner)

Sim-Zeit | Rolle | Methode Route | HTTP-Status | Zimmer | Notiz
---|---|---|---|---|---
06:55 | Regie | GET /api/auth/dev-login | 200 | – | Nutzerliste (Schnell-Login)
06:55 | DM | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Supervisor | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | FO | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Technik | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Anna | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Petra | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Lucia | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Sofia | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Jana | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | Tim | POST /api/auth/dev-login | 200 | – | Schnell-Login
06:55 | DM | GET /api/housekeepers | 200 | – | Level prüfen
06:55 | Regie | POST /api/sim/clock set 2026-12-07T09:00 | 200 | – | –
09:00 | Regie | POST /api/sim/clock faktor 1 | 200 | – | –
09:00 | Regie | POST /api/sim/clock weiter | 200 | – | –
09:00 | Regie | – Karte 1 – Tagesplan | – | – | übersprungen (Start nach diesem Zeitpunkt)
09:00 | Regie | – Karte 2 – Maria krank | – | – | übersprungen (Start nach diesem Zeitpunkt)
09:00 | Regie | – Prüfung Listen raus | – | – | übersprungen (Start nach diesem Zeitpunkt)
09:00 | DM | POST /api/import/batches | 200 | – | Import INHOUSE (87 Zeilen)
09:00 | DM | POST /api/import/batches/cmwvr5i1y003vm18rl17gnrox/apply | 200 | – | übernehmen INHOUSE
09:00 | DM | POST /api/import/batches | 200 | – | Import DEPARTURES (65 Zeilen)
09:00 | DM | POST /api/import/batches/cmwvr5i5y006em18rwmgem0er/apply | 200 | – | übernehmen DEPARTURES
09:00 | DM | POST /api/import/batches | 200 | – | Import ARRIVALS (22 Zeilen)
09:00 | DM | POST /api/import/batches/cmwvr5i92008dm18r3c8tv2pc/apply | 200 | – | übernehmen ARRIVALS
09:00 | DM | POST /api/import/batches | 200 | – | Import FORECAST (14 Zeilen)
09:00 | DM | POST /api/import/batches/cmwvr5ic60093m18rjxspeybl/apply | 200 | – | übernehmen FORECAST
09:00 | DM | POST /api/import/batches | 200 | – | Import TRACES (14 Zeilen)
09:00 | DM | POST /api/import/batches/cmwvr5ifj009zm18rx3pex8vk/apply | 200 | – | übernehmen TRACES
09:00 | DM | – Import | – | – | erkannt INHOUSE,DEPARTURES,ARRIVALS,FORECAST,TRACES · übernommen INHOUSE,DEPARTURES,ARRIVALS,FORECAST,TRACES
09:00 | DM | GET /api/planung/team?date=2026-12-07 | 200 | – | Team laden
09:00 | DM | PUT /api/planung/team | 200 | – | Team: 7 HK
09:00 | DM | PUT /api/planung/floors | 200 | – | Etagen 1–5 → Supervisor
09:00 | DM | POST /api/dayplan/merge | 200 | – | Tagesplan erstellen
09:00 | DM | POST /api/autoplan/propose | 200 | – | Vorschlag
09:00 | DM | POST /api/autoplan/confirm | 409 | – | Plan bestätigen code=OPEN_ROOMS (erwartet)
09:00 | DM | POST /api/autoplan/confirm | 200 | – | Plan bestätigen (offene akzeptiert)
09:00 | DM | – Plan | ok | – | zugeteilt 70, offen 17
09:00 | Regie | GET /api/import/status | 200 | – | Plan bestätigt → Listen live
09:00 | Regie | POST /api/sim/clock faktor 20 | 200 | – | –
09:00 | Regie | Messwert 4 | – | – | 09:00: Anna 13.25, Petra 10, Lucia 10.25, Sofia 9.5, Jana 12, Tim 7 · Spanne Vollzeit 3.75 (> 1,5) · Jana (L1) 12 vs. Ø L2/L3 10.75
09:00 | Regie | SIMON-KARTE 3 | – | – | nur protokolliert (--ohne-karten)
09:00 | FO | POST /api/rooms/cmwvr1rox0037m1fh6cflgdjl/checkout | 200 | 334 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1ryh004cm1fhxbaqqo7i/checkout | 200 | 534 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1rcv001ym1fhkzmznnyz/checkout | 200 | 221 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1reg002dm1fhgxbrhown/checkout | 200 | 236 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1r9m0018m1fhucfwzvvq/checkout | 200 | 131 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1ro2002xm1fhs3r3pkl4/checkout | 200 | 324 | Check-out
09:00 | FO | POST /api/rooms/cmwvr1rdq0026m1fh4umprajo/checkout | 200 | 229 | Check-out
09:10 | Lucia | POST /api/rooms/cmwvr1rfw002lm1fhnrw33u5z/status | 200 | 311 | Zimmer beginnen
09:10 | Lucia | – Zimmerzeit | – | 311 | 24 Min (25×1 Weg+2 ×1 ±-13%) → fertig ca. 09:34
09:10 | Petra | POST /api/rooms/cmwvr1r9m0018m1fhucfwzvvq/status | 200 | 131 | Zimmer beginnen
09:10 | Petra | – Zimmerzeit | – | 131 | 43 Min (45×1 Weg+2 ×1 ±-9%) → fertig ca. 09:53
09:10 | Anna | POST /api/rooms/cmwvr1raq001im1fhlt32rmbg/status | 200 | 204 | Zimmer beginnen
09:10 | Anna | – Zimmerzeit | – | 204 | 52 Min (25×1.75 Weg+2 ×1 ±15%) → fertig ca. 10:02
09:10 | Sofia | POST /api/rooms/cmwvr1ro2002xm1fhs3r3pkl4/status | 200 | 324 | Zimmer beginnen
09:10 | Sofia | – Zimmerzeit | – | 324 | 45 Min (45×1 Weg+2 ×1 ±-4%) → fertig ca. 09:55
09:10 | Tim | POST /api/rooms/cmwvr1r72000qm1fh5yi3nk4q/status | 200 | 112 | Zimmer beginnen
09:10 | Tim | – Zimmerzeit | – | 112 | 41 Min (25×1 Weg+2 ×1.4 ±9%) → fertig ca. 09:51
09:10 | Jana | POST /api/rooms/cmwvr1r8h0011m1fhiyvnf0dr/status | 200 | 124 | Zimmer beginnen
09:10 | Jana | – Zimmerzeit | – | 124 | 38 Min (25×1 Weg+2 ×1.25 ±13%) → fertig ca. 09:48
09:15 | FO | POST /api/rooms/cmwvr1r6w000nm1fh4ffyauw3/checkout | 200 | 109 | Check-out
09:25 | Supervisor | POST /api/rooms/cmwvr1r7f000rm1fh4983a2zc/status | 200 | 114 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvr1r89000zm1fhs266ciyr/status | 200 | 122 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvr1ram001hm1fhvcy2v02h/status | 200 | 203 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvr1rbm001qm1fh9az5lpeu/status | 200 | 212 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rci001wm1fhsz573bsj/status | 200 | 219 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rea002bm1fhljdb5e6p/status | 200 | 234 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1res002em1fh7elivifd/status | 200 | 237 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rnz002wm1fh57aiwkim/status | 200 | 323 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1ron0032m1fhbvmmk4j9/status | 200 | 329 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rpf003cm1fh7v4tj67c/status | 200 | 401 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rxj003vm1fhu6ukot2c/status | 200 | 434 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1rxz0042m1fh6qjtr4ji/status | 200 | 518 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1ry40045m1fhmucv91qf/status | 200 | 522 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1ry70046m1fh7seqj0g9/status | 200 | 523 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1ryw004im1fh9eo4xivr/status | 200 | 525 | Abnahme
09:26 | Supervisor | POST /api/rooms/cmwvr1ryj004dm1fh4mc8tsk9/status | 200 | 535 | Abnahme
09:29 | FO | POST /api/rooms/cmwvr1rq0003jm1fhylatcjha/checkout | 200 | 418 | Check-out
09:30 | Supervisor | GET /api/rooms/guest-access | 200 | – | Zimmer-Code für 214 holen
09:30 | Gast | POST /api/guest/r/:code/dnd | 201 | 214 | Gastseite: Bitte nicht stören (2 Std.)
09:30 | DM (Live) | WS guestrequest:new/notification:new | ok | – | DND 214: 118 ms
09:34 | Lucia | POST /api/rooms/cmwvr1rfw002lm1fhnrw33u5z/status | 200 | 311 | fertig
09:34 | Lucia | POST /api/rooms/cmwvr1rlw002mm1fherzrr91c/status | 200 | 312 | Zimmer beginnen
09:34 | Lucia | – Zimmerzeit | – | 312 | 33 Min (25×1 Wäsche+10 Weg+2 ×1 ±-10%) → fertig ca. 10:07
09:39 | FO | POST /api/rooms/cmwvr1r920014m1fhkv0w668v/checkout | 200 | 127 | Check-out
09:46 | Supervisor | POST /api/rooms/cmwvr1rfw002lm1fhnrw33u5z/status | 200 | 311 | Abnahme
09:48 | Jana | POST /api/rooms/cmwvr1r8h0011m1fhiyvnf0dr/status | 200 | 124 | fertig
09:48 | Jana | POST /api/rooms/cmwvr1rq0003jm1fhylatcjha/status | 200 | 418 | Zimmer beginnen
09:48 | Jana | – Zimmerzeit | – | 418 | 62 Min (45×1 Weg+2 Etage+5 ×1.25 ±-5%) → fertig ca. 10:50
09:51 | Tim | POST /api/rooms/cmwvr1r72000qm1fh5yi3nk4q/status | 200 | 112 | fertig
09:51 | Tim | POST /api/rooms/cmwvr1r7h000sm1fhuoofte0k/status | 200 | 115 | Zimmer beginnen
09:51 | Tim | – Zimmerzeit | – | 115 | 56 Min (25×1 Wäsche+10 Weg+2 ×1.4 ±8%) → fertig ca. 10:47
09:53 | Petra | POST /api/rooms/cmwvr1r9m0018m1fhucfwzvvq/status | 200 | 131 | fertig
09:53 | Petra | POST /api/rooms/cmwvr1r9y001bm1fhx0ao1o5k/status | 200 | 134 | Zimmer beginnen
09:53 | Petra | – Zimmerzeit | – | 134 | 51 Min (25×1.5 Wäsche+10 Weg+2 ×1 ±3%) → fertig ca. 10:44
09:55 | Sofia | POST /api/rooms/cmwvr1ro2002xm1fhs3r3pkl4/status | 200 | 324 | fertig
09:55 | Sofia | POST /api/rooms/cmwvr1rbt001sm1fhyhwrnsuw/status | 200 | 215 | Zimmer beginnen
09:55 | Sofia | – Zimmerzeit | – | 215 | 33 Min (25×1 Weg+2 Etage+5 ×1 ±3%) → fertig ca. 10:28
09:59 | FO | POST /api/rooms/cmwvr1r7l000um1fhd9s41n6g/checkout | 200 | 117 | Check-out
10:02 | Anna | POST /api/rooms/cmwvr1raq001im1fhlt32rmbg/status | 200 | 204 | fertig
10:02 | Supervisor | POST /api/rooms/cmwvr1r72000qm1fh5yi3nk4q/status | 200 | 112 | Abnahme
10:02 | Supervisor | POST /api/rooms/cmwvr1r8h0011m1fhiyvnf0dr/status | 200 | 124 | Abnahme
10:02 | Anna | POST /api/rooms/cmwvr1rb1001lm1fh4758i582/status | 200 | 207 | Zimmer beginnen
10:02 | Anna | – Zimmerzeit | – | 207 | 25 Min (25×1 Weg+2 ×1 ±-8%) → fertig ca. 10:27
10:07 | Supervisor | POST /api/rooms/cmwvr1r9m0018m1fhucfwzvvq/status | 200 | 131 | Abnahme
10:07 | Supervisor | POST /api/rooms/cmwvr1ro2002xm1fhs3r3pkl4/status | 200 | 324 | Abnahme
10:07 | Lucia | POST /api/rooms/cmwvr1rlw002mm1fherzrr91c/status | 200 | 312 | fertig
10:08 | Lucia | POST /api/rooms/cmwvr1rm9002om1fh9r1gctbz/status | 200 | 315 | Zimmer beginnen
10:08 | Lucia | – Zimmerzeit | – | 315 | 34 Min (25×1 Wäsche+10 Weg+2 ×1 ±-8%) → fertig ca. 10:42
10:09 | FO | POST /api/rooms/cmwvr1ryt004gm1fhgx49z3vx/checkout | 200 | 429 | Check-out
10:12 | Supervisor | POST /api/rooms/cmwvr1raq001im1fhlt32rmbg/status | 200 | 204 | Abnahme
10:15 | Anna | POST /api/rooms/cmwvr1rb1001lm1fh4758i582/defects | 201 | 207 | Mangel: Dusche tropft
10:15 | DM (Live) | WS notification:new/workorder:update | ok | – | Mangel Dusche: 88 ms
10:15 | Technik | PATCH /api/workorders/cmwvrafd300v8m18rat9sh1bd | 200 | 207 | Auftrag → ACK
10:21 | Technik | PATCH /api/workorders/cmwvrafd300v8m18rat9sh1bd | 200 | 207 | Auftrag → IN_PROGRESS
10:22 | Supervisor | POST /api/rooms/cmwvr1rlw002mm1fherzrr91c/status | 200 | 312 | Abnahme
10:25 | FO | POST /api/rooms/cmwvr1rx5003rm1fhrd57gh06/checkout | 200 | 428 | Check-out
10:28 | Anna | POST /api/rooms/cmwvr1rb1001lm1fh4758i582/status | 200 | 207 | fertig
10:28 | Anna | – (Liste) | – | 214 | DND laut Liste – übersprungen
10:28 | Anna | POST /api/rooms/cmwvr1rc0001tm1fhcn5jq180/status | 200 | 216 | Zimmer beginnen
10:28 | Anna | – Zimmerzeit | – | 216 | 23 Min (25×1 Weg+2 ×1 ±-17%) → fertig ca. 10:51
10:29 | Sofia | POST /api/rooms/cmwvr1rbt001sm1fhyhwrnsuw/status | 200 | 215 | fertig
10:29 | Sofia | POST /api/rooms/cmwvr1rcf001vm1fh01d6omhq/status | 200 | 218 | Zimmer beginnen
10:29 | Sofia | – Zimmerzeit | – | 218 | 47 Min (25×1 Wäsche+10 Allergie+10 Weg+2 ×1 ±1%) → fertig ca. 11:16
10:30 | FO | POST /api/rooms/cmwvr1rew002fm1fha9cnhv5j/checkout | 200 | 301 | Check-out
10:30 | FO | POST /api/rooms/cmwvr1ryv004hm1fhgax6msjk/checkout | 200 | 430 | Check-out
10:31 | FO | POST /api/rooms/cmwvr1rm2002nm1fhbyg7v2ie/checkout | 200 | 314 | Check-out
10:38 | Supervisor | POST /api/rooms/cmwvr1rb1001lm1fh4758i582/status | 200 | 207 | Abnahme
10:39 | FO | POST /api/rooms/cmwvr1rnx002vm1fhil622dkf/checkout | 200 | 322 | Check-out
10:42 | FO | POST /api/rooms/cmwvr1ro80030m1fho7zl1bj1/checkout | 200 | 327 | Check-out
10:42 | Lucia | POST /api/rooms/cmwvr1rm9002om1fh9r1gctbz/status | 200 | 315 | fertig
10:43 | Lucia | POST /api/rooms/cmwvr1rxs003zm1fheammnlxy/status | 200 | 514 | Zimmer beginnen
10:43 | Lucia | – Zimmerzeit | – | 514 | 50 Min (25×1.5 Weg+2 Etage+5 ×1 ±11%) → fertig ca. 11:32
10:43 | Supervisor | POST /api/rooms/cmwvr1rbt001sm1fhyhwrnsuw/status | 200 | 215 | Abnahme
10:44 | Petra | POST /api/rooms/cmwvr1r9y001bm1fhx0ao1o5k/status | 200 | 134 | fertig
10:45 | Regie | SIMON-KARTE 4 | – | – | nur protokolliert (--ohne-karten)
10:45 | DM | PATCH /api/arrivals/cmwvr5l2e00okm18rs4lox946 | 200 | 430 | VIP früher: ETA 11:30, sofort nötig
10:45 | Petra | POST /api/rooms/cmwvr1ra1001cm1fhbetojvca/status | 200 | 135 | Zimmer beginnen
10:45 | Petra | – Zimmerzeit | – | 135 | 32 Min (25×1 Weg+2 ×1 ±17%) → fertig ca. 11:17
10:46 | Technik | PATCH /api/workorders/cmwvrafd300v8m18rat9sh1bd | 200 | 207 | Auftrag → RESOLVED
10:47 | Tim | POST /api/rooms/cmwvr1r7h000sm1fhuoofte0k/status | 200 | 115 | fertig
10:48 | Tim | POST /api/rooms/cmwvr1r7i000tm1fhhekup91j/status | 200 | 116 | Zimmer beginnen
10:48 | Tim | – Zimmerzeit | – | 116 | 35 Min (25×1 Weg+2 ×1.4 ±-8%) → fertig ca. 11:23
10:50 | Jana | POST /api/rooms/cmwvr1rq0003jm1fhylatcjha/status | 200 | 418 | fertig
10:51 | Jana | POST /api/rooms/cmwvr1r950015m1fhg64u817u/status | 200 | 128 | Zimmer beginnen
10:51 | Jana | – Zimmerzeit | – | 128 | 47 Min (25×1 Weg+2 Etage+5 ×1.25 ±18%) → fertig ca. 11:37
10:51 | Anna | POST /api/rooms/cmwvr1rc0001tm1fhcn5jq180/status | 200 | 216 | fertig
10:52 | Anna | – (Liste) | – | 214 | DND laut Liste – übersprungen
10:52 | Anna | POST /api/rooms/cmwvr1rc7001um1fhme6qryq6/status | 200 | 217 | Zimmer beginnen
10:52 | Anna | – Zimmerzeit | – | 217 | 31 Min (25×1 Weg+2 ×1 ±13%) → fertig ca. 11:23
10:53 | Supervisor | POST /api/rooms/cmwvr1rm9002om1fh9r1gctbz/status | 200 | 315 | Abnahme
10:56 | FO | POST /api/rooms/cmwvr1re6002am1fhr30lr1qj/checkout | 200 | 233 | Check-out
10:59 | FO | POST /api/rooms/cmwvr1rbe001om1fhnvn41k5a/checkout | 200 | 210 | Check-out
10:59 | Supervisor | POST /api/rooms/cmwvr1r7h000sm1fhuoofte0k/status | 200 | 115 | Abnahme
10:59 | Supervisor | POST /api/rooms/cmwvr1r9y001bm1fhx0ao1o5k/status | 200 | 134 | Abnahme
11:00 | Regie | POST /api/sim/clock pause | 200 | – | –
