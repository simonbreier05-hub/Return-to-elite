# Protokoll Tag 1 (Runner)

Sim-Zeit | Rolle | Methode Route | HTTP-Status | Zimmer | Notiz
---|---|---|---|---|---
07:00 | Regie | GET /api/auth/dev-login | 200 | – | Nutzerliste (Schnell-Login)
07:00 | DM | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Supervisor | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | FO | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Technik | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Anna | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Petra | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Lucia | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Sofia | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Jana | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | Tim | POST /api/auth/dev-login | 200 | – | Schnell-Login
07:00 | DM | GET /api/housekeepers | 200 | – | Level prüfen
07:00 | Regie | POST /api/sim/clock faktor 1 | 200 | – | –
07:00 | Regie | POST /api/sim/clock weiter | 200 | – | –
07:00 | Regie | SIMON-KARTE 1 | – | – | angezeigt
07:00 | Regie | POST /api/sim/clock pause | 200 | – | –
07:00 | Regie | POST /api/sim/clock weiter | 200 | – | –
07:38 | Regie | POST /api/sim/clock pause | 200 | – | –
07:38 | Regie | POST /api/sim/clock weiter | 200 | – | –
07:38 | Regie | GET /api/import/status | 200 | – | Plan bestätigt → Listen live
07:38 | Regie | POST /api/sim/clock faktor 3 | 200 | – | –
07:40 | Regie | SIMON-KARTE 2 | – | – | angezeigt
07:40 | Regie | POST /api/sim/clock pause | 200 | – | –
07:40 | Regie | POST /api/sim/clock weiter | 200 | – | –
07:55 | FO | POST /api/rooms/cmwvrejjb0037m1hbfsy69z9g/checkout | 200 | 334 | Check-out
08:00 | FO | POST /api/rooms/cmwvrejt7004cm1hbgxaahxpv/checkout | 200 | 534 | Check-out
08:19 | FO | POST /api/rooms/cmwvreja1001ym1hbks6li4yb/checkout | 200 | 221 | Check-out
08:36 | FO | POST /api/rooms/cmwvrejbg002dm1hbvyz5qklw/checkout | 200 | 236 | Check-out
08:49 | FO | POST /api/rooms/cmwvrej7t0018m1hbm43girdu/checkout | 200 | 131 | Check-out
08:56 | FO | POST /api/rooms/cmwvrejiu002xm1hbt312kfyt/checkout | 200 | 324 | Check-out
08:57 | FO | POST /api/rooms/cmwvrejap0026m1hb2kdgrwf6/checkout | 200 | 229 | Check-out
09:00 | Regie | Messwert 4 | – | – | 09:00: Anna 17.25, Petra 11, Lucia 14, Sofia 13.75, Jana 13, Tim 9.5 · Spanne Vollzeit 6.25 (> 1,5) · Jana (L1) 13 vs. Ø L2/L3 14.00
09:00 | Regie | SIMON-KARTE 3 | – | – | angezeigt
09:00 | Regie | POST /api/sim/clock pause | 200 | – | –
09:00 | Regie | POST /api/sim/clock weiter | 200 | – | –
09:10 | Lucia | POST /api/rooms/cmwvrej6j000lm1hb2q6wrvj3/status | 200 | 104 | Zimmer beginnen
09:10 | Lucia | – Zimmerzeit | – | 104 | 54 Min (25×2 Weg+2 ×1 ±3%) → fertig ca. 10:04
09:10 | Anna | POST /api/rooms/cmwvrej6y000sm1hbnxpkm4ai/status | 200 | 115 | Zimmer beginnen
09:10 | Anna | – Zimmerzeit | – | 115 | 34 Min (25×1 Wäsche+10 Weg+2 ×1 ±-9%) → fertig ca. 09:44
09:10 | Sofia | POST /api/rooms/cmwvrejjw003hm1hbauc0054p/status | 200 | 416 | Zimmer beginnen
09:10 | Sofia | – Zimmerzeit | – | 416 | 38 Min (25×1 Wäsche+10 Weg+2 ×1 ±4%) → fertig ca. 09:48
09:10 | Petra | POST /api/rooms/cmwvrejiu002xm1hbt312kfyt/status | 200 | 324 | Zimmer beginnen
09:10 | Petra | – Zimmerzeit | – | 324 | 47 Min (45×1 Weg+2 ×1 ±0%) → fertig ca. 09:57
09:10 | Jana | POST /api/rooms/cmwvrej7t0018m1hbm43girdu/status | 200 | 131 | Zimmer beginnen
09:10 | Jana | – Zimmerzeit | – | 131 | 65 Min (45×1 Weg+2 ×1.25 ±10%) → fertig ca. 10:15
09:10 | Tim | POST /api/rooms/cmwvrej9s001tm1hbpzvwcldy/status | 200 | 216 | Zimmer beginnen
09:10 | Tim | – Zimmerzeit | – | 216 | 38 Min (25×1 Weg+2 ×1.4 ±-1%) → fertig ca. 09:48
09:15 | FO | POST /api/rooms/cmwvrej6n000nm1hb1n2hx882/checkout | 200 | 109 | Check-out
09:25 | Supervisor | POST /api/rooms/cmwvrej8n001hm1hbvo49jpyz/status | 200 | 203 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrej9j001qm1hbu1uqkcqm/status | 200 | 212 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrej9y001wm1hbc9vem8ez/status | 200 | 219 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrejbc002bm1hbyegt8dso/status | 200 | 234 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrejbi002em1hb8awysmel/status | 200 | 237 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrejjn003cm1hbq7tiqcxf/status | 200 | 401 | Abnahme
09:25 | Supervisor | POST /api/rooms/cmwvrejkv003vm1hbzsfbo3oc/status | 200 | 434 | Abnahme
09:29 | FO | POST /api/rooms/cmwvrejjz003jm1hbwedhj6cn/checkout | 200 | 418 | Check-out
09:30 | Supervisor | GET /api/rooms/guest-access | 200 | – | Zimmer-Code für 214 holen
09:30 | Gast | POST /api/guest/r/:code/dnd | 201 | 214 | Gastseite: Bitte nicht stören (2 Std.)
09:30 | DM (Live) | WS guestrequest:new/notification:new | ok | – | DND 214: 68 ms
09:39 | FO | POST /api/rooms/cmwvrej7m0014m1hbdlbeooyi/checkout | 200 | 127 | Check-out
09:44 | Anna | POST /api/rooms/cmwvrej6y000sm1hbnxpkm4ai/status | 200 | 115 | fertig
09:44 | Anna | POST /api/rooms/cmwvrej71000tm1hbjpktxwqt/status | 200 | 116 | Zimmer beginnen
09:44 | Anna | – Zimmerzeit | – | 116 | 23 Min (25×1 Weg+2 ×1 ±-14%) → fertig ca. 10:07
09:48 | Sofia | POST /api/rooms/cmwvrejjw003hm1hbauc0054p/status | 200 | 416 | fertig
09:48 | Tim | POST /api/rooms/cmwvrej9s001tm1hbpzvwcldy/status | 200 | 216 | fertig
09:48 | Tim | POST /api/rooms/cmwvreja0001xm1hbzvkenim9/status | 200 | 220 | Zimmer beginnen
09:48 | Tim | – Zimmerzeit | – | 220 | 57 Min (25×1 Wäsche+10 Weg+2 ×1.4 ±10%) → fertig ca. 10:45
09:48 | Sofia | POST /api/rooms/cmwvrejjz003jm1hbwedhj6cn/status | 200 | 418 | Zimmer beginnen
09:48 | Sofia | – Zimmerzeit | – | 418 | 56 Min (45×1 Weg+2 ×1 ±18%) → fertig ca. 10:44
09:57 | Petra | POST /api/rooms/cmwvrejiu002xm1hbt312kfyt/status | 200 | 324 | fertig
09:57 | Petra | POST /api/rooms/cmwvrejho002km1hbljmu7ak9/status | 200 | 310 | Zimmer beginnen
09:57 | Petra | – Zimmerzeit | – | 310 | 34 Min (25×1 Wäsche+10 Weg+2 ×1 ±-8%) → fertig ca. 10:31
09:59 | FO | POST /api/rooms/cmwvrej72000um1hbi607eihf/checkout | 200 | 117 | Check-out
10:00 | Supervisor | POST /api/rooms/cmwvrej9s001tm1hbpzvwcldy/status | 200 | 216 | Abnahme
10:00 | Supervisor | POST /api/rooms/cmwvrejjw003hm1hbauc0054p/status | 200 | 416 | Abnahme
10:04 | Lucia | POST /api/rooms/cmwvrej6j000lm1hb2q6wrvj3/status | 200 | 104 | fertig
10:04 | Lucia | POST /api/rooms/cmwvrej8j001gm1hbcg1byxsw/status | 200 | 202 | Zimmer beginnen
10:04 | Lucia | – Zimmerzeit | – | 202 | 57 Min (25×1.5 Wäsche+10 Weg+2 Etage+5 ×1 ±4%) → fertig ca. 11:01
10:07 | Anna | POST /api/rooms/cmwvrej71000tm1hbjpktxwqt/status | 200 | 116 | fertig
10:07 | Anna | POST /api/rooms/cmwvrej75000vm1hbfhp6fx32/status | 200 | 118 | Zimmer beginnen
10:07 | Anna | – Zimmerzeit | – | 118 | 32 Min (25×1 Weg+2 ×1 ±20%) → fertig ca. 10:39
10:09 | FO | POST /api/rooms/cmwvrejtl004gm1hby0rk9set/checkout | 200 | 429 | Check-out
10:15 | Anna | POST /api/rooms/cmwvrej75000vm1hbfhp6fx32/defects | 201 | 118 | Mangel: Dusche tropft
10:15 | DM (Live) | WS notification:new/workorder:update | ok | – | Mangel Dusche: 87 ms
10:15 | Technik | PATCH /api/workorders/cmww2qrub0290m18rz554grqg | 200 | 118 | Auftrag → ACK
10:15 | Jana | POST /api/rooms/cmwvrej7t0018m1hbm43girdu/status | 200 | 131 | fertig
10:15 | Jana | POST /api/rooms/cmwvrej87001cm1hbottytljf/status | 200 | 135 | Zimmer beginnen
10:15 | Jana | – Zimmerzeit | – | 135 | 36 Min (25×1 Weg+2 ×1.25 ±8%) → fertig ca. 10:51
10:21 | Technik | PATCH /api/workorders/cmww2qrub0290m18rz554grqg | 200 | 118 | Auftrag → IN_PROGRESS
10:25 | FO | POST /api/rooms/cmwvrejkj003rm1hbu1syukub/checkout | 200 | 428 | Check-out
10:30 | FO | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/checkout | 200 | 301 | Check-out
10:30 | FO | POST /api/rooms/cmwvrejtl004hm1hbv16ri1gx/checkout | 200 | 430 | Check-out
10:31 | FO | POST /api/rooms/cmwvreji6002nm1hbn777v3kp/checkout | 200 | 314 | Check-out
10:31 | Petra | POST /api/rooms/cmwvrejho002km1hbljmu7ak9/status | 200 | 310 | fertig
10:31 | Petra | POST /api/rooms/cmwvrejj70035m1hb0v9kqryw/status | 200 | 332 | Zimmer beginnen
10:31 | Petra | – Zimmerzeit | – | 332 | 45 Min (25×1.5 Wäsche+10 Weg+2 ×1 ±-10%) → fertig ca. 11:16
10:39 | FO | POST /api/rooms/cmwvrejir002vm1hb1oikdajh/checkout | 200 | 322 | Check-out
10:39 | Anna | POST /api/rooms/cmwvrej75000vm1hbfhp6fx32/status | 200 | 118 | fertig
10:39 | Anna | POST /api/rooms/cmwvrej7g0011m1hbuhg3xufu/status | 200 | 124 | Zimmer beginnen
10:39 | Anna | – Zimmerzeit | – | 124 | 28 Min (25×1 Weg+2 ×1 ±5%) → fertig ca. 11:07
10:42 | FO | POST /api/rooms/cmwvrejiy0030m1hb3z8buubu/checkout | 200 | 327 | Check-out
10:44 | Sofia | POST /api/rooms/cmwvrejjz003jm1hbwedhj6cn/status | 200 | 418 | fertig
10:44 | Sofia | POST /api/rooms/cmwvrejtl004hm1hbv16ri1gx/status | 200 | 430 | Zimmer beginnen
10:44 | Sofia | – Zimmerzeit | – | 430 | 80 Min (45×1.75 VIP+15 Weg+2 ×1 ±-17%) → fertig ca. 12:04
10:45 | Regie | SIMON-KARTE 4 | – | – | angezeigt
10:45 | Regie | POST /api/sim/clock pause | 200 | – | –
10:45 | Regie | POST /api/sim/clock weiter | 200 | – | –
10:45 | Tim | POST /api/rooms/cmwvreja0001xm1hbzvkenim9/status | 200 | 220 | fertig
10:45 | Tim | POST /api/rooms/cmwvrejab0020m1hbkjq9bmbp/status | 200 | 223 | Zimmer beginnen
10:45 | Tim | – Zimmerzeit | – | 223 | 52 Min (25×1 Wäsche+10 Weg+2 ×1.4 ±0%) → fertig ca. 11:37
10:48 | Technik | PATCH /api/workorders/cmww2qrub0290m18rz554grqg | 200 | 118 | Auftrag → RESOLVED
10:51 | Jana | POST /api/rooms/cmwvrej87001cm1hbottytljf/status | 200 | 135 | fertig
10:51 | Jana | POST /api/rooms/cmwvrej8b001em1hbkr8ku0ds/status | 200 | 137 | Zimmer beginnen
10:51 | Jana | – Zimmerzeit | – | 137 | 47 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±1%) → fertig ca. 11:38
10:55 | Supervisor | POST /api/rooms/cmwvreja0001xm1hbzvkenim9/status | 200 | 220 | Abnahme
10:55 | Supervisor | POST /api/rooms/cmwvrejjz003jm1hbwedhj6cn/status | 200 | 418 | Abnahme
10:56 | FO | POST /api/rooms/cmwvrejbb002am1hbfb29hixi/checkout | 200 | 233 | Check-out
10:59 | FO | POST /api/rooms/cmwvrej99001om1hbidzmsf1n/checkout | 200 | 210 | Check-out
11:00 | FO | PATCH /api/rooms/cmwvrejie002qm1hbv416vcj7/late-checkout | 200 | 317 | Late Check-out 14:00 von Hand
11:00 | DM (Live) | WS room:update/dayplan:updated/notification:new | ok | – | Late Check-out 317: 58 ms
11:01 | Lucia | POST /api/rooms/cmwvrej8j001gm1hbcg1byxsw/status | 200 | 202 | fertig
11:01 | Lucia | POST /api/rooms/cmwvrej9p001sm1hbgblbvm4q/status | 200 | 215 | Zimmer beginnen
11:01 | Lucia | – Zimmerzeit | – | 215 | 25 Min (25×1 Weg+2 ×1 ±-8%) → fertig ca. 11:26
11:06 | FO | POST /api/rooms/cmwvrej6q000pm1hbk4u00r1z/checkout | 200 | 111 | Check-out
11:07 | Anna | POST /api/rooms/cmwvrej7g0011m1hbuhg3xufu/status | 200 | 124 | fertig
11:07 | Anna | POST /api/rooms/cmwvrej7o0015m1hbhi92te34/status | 200 | 128 | Zimmer beginnen
11:07 | Anna | – Zimmerzeit | – | 128 | 31 Min (25×1 Weg+2 ×1 ±14%) → fertig ca. 11:38
11:09 | FO | POST /api/rooms/cmwvrejae0021m1hba5jv04wb/checkout | 200 | 224 | Check-out
11:09 | Regie (als Lukas) | PATCH /api/arrivals/:id {neededNow:true} | 200 | 430 | Regie-Eingriff: Simon bat Lukas per Chat; Sim-Supervisor liest keine Chats
11:10 | FO | POST /api/rooms/cmwvrejlu004am1hb8tmk8bsc/checkout | 200 | 530 | Check-out
11:15 | Supervisor | POST /api/rooms/cmwvrej8j001gm1hbcg1byxsw/status | 200 | 202 | Abnahme
11:16 | Petra | POST /api/rooms/cmwvrejj70035m1hb0v9kqryw/status | 200 | 332 | fertig
11:16 | Petra | POST /api/rooms/cmwvrejjk003bm1hbm5aqaygh/status | 200 | 338 | Zimmer beginnen
11:16 | Petra | – Zimmerzeit | – | 338 | 29 Min (25×1 Weg+2 ×1 ±8%) → fertig ca. 11:45
11:26 | Lucia | POST /api/rooms/cmwvrej9p001sm1hbgblbvm4q/status | 200 | 215 | fertig
11:26 | Lucia | POST /api/rooms/cmwvrej6q000pm1hbk4u00r1z/status | 200 | 111 | Zimmer beginnen
11:26 | Lucia | – Zimmerzeit | – | 111 | 54 Min (45×1 Weg+2 Etage+5 ×1 ±5%) → fertig ca. 12:20
11:30 | Regie | SIMON-KARTE 5 | – | – | angezeigt
11:30 | Regie | POST /api/sim/clock pause | 200 | – | –
11:30 | Regie | POST /api/sim/clock weiter | 200 | – | –
11:37 | Tim | POST /api/rooms/cmwvrejab0020m1hbkjq9bmbp/status | 200 | 223 | fertig
11:37 | Tim | POST /api/rooms/cmwvrejtn004jm1hbsq1npf8d/status | 200 | 531 | Zimmer beginnen
11:37 | Tim | – Zimmerzeit | – | 531 | 42 Min (25×1 Weg+2 Etage+5 ×1.4 ±-6%) → fertig ca. 12:19
11:38 | Jana | POST /api/rooms/cmwvrej8b001em1hbkr8ku0ds/status | 200 | 137 | fertig
11:38 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
11:38 | Jana | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | Zimmer beginnen
11:38 | Jana | – Zimmerzeit | – | 217 | 40 Min (25×1 Weg+2 Etage+5 ×1.25 ±-1%) → fertig ca. 12:18
11:38 | Anna | POST /api/rooms/cmwvrej7o0015m1hbhi92te34/status | 200 | 128 | fertig
11:38 | Anna | POST /api/rooms/cmwvrej7q0016m1hb46fvlv35/status | 200 | 129 | Zimmer beginnen
11:38 | Anna | – Zimmerzeit | – | 129 | 29 Min (25×1 Weg+2 ×1 ±7%) → fertig ca. 12:07
11:40 | Supervisor | POST /api/rooms/cmwvrej9p001sm1hbgblbvm4q/status | 200 | 215 | Abnahme
11:45 | Petra | POST /api/rooms/cmwvrejjk003bm1hbm5aqaygh/status | 200 | 338 | fertig
11:45 | Petra | POST /api/rooms/cmwvrejjr003em1hb6yrls0ct/status | 200 | 412 | Zimmer beginnen
11:45 | Petra | – Zimmerzeit | – | 412 | 42 Min (25×1 Wäsche+10 Weg+2 Etage+5 ×1 ±-1%) → fertig ca. 12:27
11:48 | FO | POST /api/rooms/cmwvrejti004em1hbj1csfvpg/checkout | 200 | 302 | Check-out
11:50 | Supervisor | POST /api/rooms/cmwvrejab0020m1hbkjq9bmbp/status | 200 | 223 | Abnahme
12:00 | Anna | POST /api/work/pause | 200 | 129 | Pause beginnen (über Zimmer-Pause, Grund BREAK)
12:00 | Sofia | POST /api/work/pause | 200 | 430 | Pause beginnen (über Zimmer-Pause, Grund BREAK)
12:18 | Jana | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | fertig
12:18 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
12:18 | Jana | POST /api/rooms/cmwvrejjo003dm1hb9o86shy0/status | 200 | 402 | Zimmer beginnen
12:18 | Jana | – Zimmerzeit | – | 402 | 47 Min (25×1 Weg+2 Etage+5 ×1.25 ±18%) → fertig ca. 13:05
12:19 | Tim | POST /api/rooms/cmwvrejtn004jm1hbsq1npf8d/status | 200 | 531 | fertig
12:19 | Tim | POST /api/rooms/cmwvrejto004km1hb5ib1wy5c/status | 200 | 532 | Zimmer beginnen
12:19 | Tim | – Zimmerzeit | – | 532 | 45 Min (25×1 Weg+2 ×1.4 ±19%) → fertig ca. 13:04
12:20 | Lucia | POST /api/rooms/cmwvrej6q000pm1hbk4u00r1z/status | 200 | 111 | fertig
12:20 | Lucia | POST /api/rooms/cmwvrej9w001vm1hbq358yy51/status | 200 | 218 | Zimmer beginnen
12:20 | Lucia | – Zimmerzeit | – | 218 | 44 Min (25×1 Wäsche+10 Allergie+10 Weg+2 Etage+5 ×1 ±-16%) → fertig ca. 13:04
12:27 | Petra | POST /api/rooms/cmwvrejjr003em1hb6yrls0ct/status | 200 | 412 | fertig
12:27 | Petra | POST /api/rooms/cmwvrejjv003gm1hbp8vf3oub/status | 200 | 415 | Zimmer beginnen
12:27 | Petra | – Zimmerzeit | – | 415 | 22 Min (25×1 Weg+2 ×1 ±-18%) → fertig ca. 12:49
12:30 | Anna | POST /api/work/pause | 200 | 129 | Pausenende
12:30 | Lucia | POST /api/work/pause | 200 | 218 | Pause beginnen (über Zimmer-Pause, Grund BREAK)
12:30 | Petra | POST /api/work/pause | 200 | 415 | Pause beginnen (über Zimmer-Pause, Grund BREAK)
12:30 | Sofia | POST /api/work/pause | 200 | 430 | Pausenende
12:31 | Supervisor | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | Abnahme abgelehnt (Nacharbeit)
12:34 | Sofia | POST /api/rooms/cmwvrejtl004hm1hbv16ri1gx/status | 200 | 430 | fertig
12:34 | Sofia | POST /api/rooms/cmwvrejk1003km1hb33wre8dv/status | 200 | 419 | Zimmer beginnen
12:34 | Sofia | – Zimmerzeit | – | 419 | 28 Min (25×1 Weg+2 ×1 ±3%) → fertig ca. 13:02
12:37 | Anna | POST /api/rooms/cmwvrej7q0016m1hb46fvlv35/status | 200 | 129 | fertig
12:37 | Anna | POST /api/rooms/cmwvrej84001bm1hbshfgqbtw/status | 200 | 134 | Zimmer beginnen
12:37 | Anna | – Zimmerzeit | – | 134 | 47 Min (25×1.5 Wäsche+10 Weg+2 ×1 ±-6%) → fertig ca. 13:24
12:41 | Supervisor | POST /api/rooms/cmwvrejjr003em1hb6yrls0ct/status | 200 | 412 | Abnahme
12:46 | Supervisor | POST /api/rooms/cmwvrejtl004hm1hbv16ri1gx/status | 200 | 430 | Abnahme
12:46 | FO | PATCH /api/arrivals/cmwvxhagd01npm18rtgshb49p | 200 | 430 | Check-in
13:00 | Supervisor | GET /api/rooms/guest-access | 200 | – | Zimmer-Code für 115 holen
13:00 | Gast | POST /api/guest/r/:code/clean-request | 201 | 115 | Gastseite: Reinigung ab 13:00
13:00 | DM (Live) | WS guestrequest:new/notification:new | ok | – | Reinigungswunsch 115: 503 ms
13:00 | Lucia | – (keine Aktion) | – | 218 | Pausenende NICHT gemeldet (Drehbuch: vergisst Pausenende)
13:00 | Petra | POST /api/work/pause | 200 | 415 | Pausenende
13:00 | Jana | POST /api/work/pause | 200 | 402 | Pause beginnen (über Zimmer-Pause, Grund BREAK)
13:02 | Sofia | POST /api/rooms/cmwvrejk1003km1hb33wre8dv/status | 200 | 419 | fertig
13:02 | Sofia | POST /api/rooms/cmwvrejk2003lm1hbbs5a2mnm/status | 200 | 420 | Zimmer beginnen
13:02 | Sofia | – Zimmerzeit | – | 420 | 22 Min (25×1 Weg+2 ×1 ±-19%) → fertig ca. 13:24
13:04 | Tim | POST /api/rooms/cmwvrejto004km1hb5ib1wy5c/status | 200 | 532 | fertig
13:04 | Tim | GET /api/lists/housekeeper | 200 | – | –
13:04 | Tim | – Schichtende | – | – | offen in Liste: 3 (204, 533, 530)
13:16 | Supervisor | POST /api/rooms/cmwvrejk1003km1hb33wre8dv/status | 200 | 419 | Abnahme
13:19 | Petra | POST /api/rooms/cmwvrejjv003gm1hbp8vf3oub/status | 200 | 415 | fertig
13:19 | Petra | POST /api/rooms/cmwvrejjx003im1hb2k0z5zk9/status | 200 | 417 | Zimmer beginnen
13:19 | Petra | – Zimmerzeit | – | 417 | 29 Min (25×1 Weg+2 ×1 ±8%) → fertig ca. 13:48
13:24 | Sofia | POST /api/rooms/cmwvrejk2003lm1hbbs5a2mnm/status | 200 | 420 | fertig
13:24 | Sofia | POST /api/rooms/cmwvrejk5003mm1hbp03he2f0/status | 200 | 421 | Zimmer beginnen
13:24 | Sofia | – Zimmerzeit | – | 421 | 29 Min (25×1 Weg+2 ×1 ±9%) → fertig ca. 13:53
13:24 | Anna | POST /api/rooms/cmwvrej84001bm1hbshfgqbtw/status | 200 | 134 | fertig
13:24 | Anna | POST /api/rooms/cmwvrej89001dm1hbu3m4hmkj/status | 200 | 136 | Zimmer beginnen
13:24 | Anna | – Zimmerzeit | – | 136 | 41 Min (25×1 Wäsche+10 Weg+2 ×1 ±10%) → fertig ca. 14:05
13:30 | Jana | POST /api/work/pause | 200 | 402 | Pausenende
13:31 | Supervisor | POST /api/rooms/cmwvrejjv003gm1hbp8vf3oub/status | 200 | 415 | Abnahme
13:35 | Jana | POST /api/rooms/cmwvrejjo003dm1hb9o86shy0/status | 200 | 402 | fertig
13:35 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
13:35 | Jana | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | Nacharbeit beginnen
13:35 | Jana | – Zimmerzeit | – | 217 | 10 Min (Nacharbeit 10) → fertig ca. 13:45
13:36 | Supervisor | POST /api/rooms/cmwvrejk2003lm1hbbs5a2mnm/status | 200 | 420 | Abnahme
13:45 | Lucia | – (selbst) | – | 218 | niemand hat angestoßen – meldet sich um 13:45 selbst zurück
13:45 | Lucia | POST /api/work/pause | 200 | 218 | Pausenende (selbst, verspätet)
13:45 | Jana | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | fertig
13:45 | Jana | POST /api/rooms/cmwvrejtj004fm1hbkcw7jrk7/status | 200 | 426 | Zimmer beginnen
13:45 | Jana | – Zimmerzeit | – | 426 | 55 Min (25×1 Wäsche+10 Weg+2 Etage+5 ×1.25 ±6%) → fertig ca. 14:40
13:46 | Supervisor | POST /api/rooms/cmwvrejjo003dm1hb9o86shy0/status | 200 | 402 | Abnahme
13:48 | Petra | POST /api/rooms/cmwvrejjx003im1hb2k0z5zk9/status | 200 | 417 | fertig
13:48 | Petra | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/status | 200 | 301 | Zimmer beginnen
13:48 | Petra | – Zimmerzeit | – | 301 | 59 Min (45×1 Weg+2 Etage+5 ×1 ±14%) → fertig ca. 14:47
13:53 | Sofia | POST /api/rooms/cmwvrejk5003mm1hbp03he2f0/status | 200 | 421 | fertig
13:53 | Sofia | POST /api/rooms/cmwvrejk9003nm1hbqc0rt1f0/status | 200 | 422 | Zimmer beginnen
13:53 | Sofia | – Zimmerzeit | – | 422 | 22 Min (25×1 Weg+2 ×1 ±-17%) → fertig ca. 14:15
13:56 | Supervisor | POST /api/rooms/cmwvrej9u001um1hbaolq38c2/status | 200 | 217 | Abnahme
14:00 | FO | POST /api/rooms/cmwvrejie002qm1hbv416vcj7/checkout | 200 | 317 | Check-out
14:00 | FO | PATCH /api/arrivals/cmwvxha9901n5m18rlhwjcf15 | 200 | 234 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxha8x01n1m18rpsxn35mk | 200 | 212 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxhafx01nhm18rwvd7vf41 | 200 | 418 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxhag101njm18rwg0v1969 | 200 | 434 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxha9601n3m18r8ugdc4yq | 200 | 219 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxha8t01mzm18rn5azzmt0 | 200 | 203 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxha9c01n7m18rrruh3vo1 | 200 | 237 | Check-in
14:00 | FO | PATCH /api/arrivals/cmwvxhafu01nfm18ryj3rw2jd | 200 | 401 | Check-in
14:01 | Supervisor | POST /api/rooms/cmwvrejjx003im1hb2k0z5zk9/status | 200 | 417 | Abnahme
14:02 | Regie | POST /api/sim/clock pause | 200 | – | –

<!-- neuer Lauf 2026-11-25T14:59:21.914Z -->
14:02 | Regie | GET /api/auth/dev-login | 200 | – | Nutzerliste (Schnell-Login)
14:02 | DM | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Supervisor | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | FO | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Technik | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Anna | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Petra | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Lucia | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Sofia | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Jana | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | Tim | POST /api/auth/dev-login | 200 | – | Schnell-Login
14:02 | DM | GET /api/housekeepers | 200 | – | Level prüfen
14:02 | Regie | POST /api/sim/clock set 2026-12-07T14:02 | 200 | – | –
14:02 | Regie | POST /api/sim/clock faktor 3 | 200 | – | –
14:02 | Regie | POST /api/sim/clock weiter | 200 | – | –
14:02 | Regie | – Karte 1 – Tagesplan | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Karte 2 – Maria krank | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Prüfung Listen raus | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Karte 3 – Schichtbeginn | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Gast 214 DND | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Mangel Dusche tropft | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Karte 4 – VIP 430 früher | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Late Check-out 317 | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Karte 5 – VIP ist da | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – DND 214 abgelaufen? | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Supervisor lehnt Abnahme ab | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Regie | – Gast 115 Reinigung ab 13 Uhr | – | – | übersprungen (Start nach diesem Zeitpunkt)
14:02 | Anna | – Zimmerzeit | – | 136 | 41 Min (25×1 Wäsche+10 Weg+2 ×1 ±10%) → fertig ca. 14:43
14:02 | Lucia | – Zimmerzeit | – | 218 | 40 Min (25×1 Wäsche+10 Allergie+10 Weg+2 ×1 ±-16%) → fertig ca. 14:42
14:02 | Sofia | – Zimmerzeit | – | 422 | 22 Min (25×1 Weg+2 ×1 ±-17%) → fertig ca. 14:24
14:02 | Jana | – Zimmerzeit | – | 426 | 49 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±6%) → fertig ca. 14:51
14:02 | Tim | GET /api/lists/housekeeper | 200 | – | –
14:02 | Tim | – Schichtende | – | – | offen in Liste: 3 (204, 533, 530)
14:02 | Petra | – Zimmerzeit | – | 301 | 53 Min (45×1 Weg+2 ×1 ±14%) → fertig ca. 14:55
14:02 | FO | POST /api/rooms/cmwvrejjb0037m1hbfsy69z9g/checkout | 200 | 334 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejt7004cm1hbgxaahxpv/checkout | 200 | 534 | Check-out
14:02 | FO | POST /api/rooms/cmwvreja1001ym1hbks6li4yb/checkout | 200 | 221 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejbg002dm1hbvyz5qklw/checkout | 200 | 236 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej7t0018m1hbm43girdu/checkout | 200 | 131 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejiu002xm1hbt312kfyt/checkout | 200 | 324 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejap0026m1hb2kdgrwf6/checkout | 200 | 229 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej6n000nm1hb1n2hx882/checkout | 200 | 109 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejjz003jm1hbwedhj6cn/checkout | 200 | 418 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej7m0014m1hbdlbeooyi/checkout | 200 | 127 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej72000um1hbi607eihf/checkout | 200 | 117 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejtl004gm1hby0rk9set/checkout | 200 | 429 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejkj003rm1hbu1syukub/checkout | 200 | 428 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/checkout | 200 | 301 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejtl004hm1hbv16ri1gx/checkout | 200 | 430 | Check-out
14:02 | FO | POST /api/rooms/cmwvreji6002nm1hbn777v3kp/checkout | 200 | 314 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejir002vm1hb1oikdajh/checkout | 200 | 322 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejiy0030m1hb3z8buubu/checkout | 200 | 327 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejbb002am1hbfb29hixi/checkout | 200 | 233 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej99001om1hbidzmsf1n/checkout | 200 | 210 | Check-out
14:02 | FO | POST /api/rooms/cmwvrej6q000pm1hbk4u00r1z/checkout | 200 | 111 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejae0021m1hba5jv04wb/checkout | 200 | 224 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejlu004am1hb8tmk8bsc/checkout | 200 | 530 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejti004em1hbj1csfvpg/checkout | 200 | 302 | Check-out
14:02 | FO | POST /api/rooms/cmwvrejie002qm1hbv416vcj7/checkout | 200 | 317 | Check-out
14:05 | Anna | POST /api/rooms/cmwvrej89001dm1hbu3m4hmkj/status | 200 | 136 | fertig
14:05 | Anna | POST /api/rooms/cmwvrejim002sm1hb15dhe5wf/status | 200 | 319 | Zimmer beginnen
14:05 | Anna | – Zimmerzeit | – | 319 | 30 Min (25×1 Weg+2 Etage+5 ×1 ±-6%) → fertig ca. 14:35
14:06 | Supervisor | POST /api/rooms/cmwvrejk5003mm1hbp03he2f0/status | 200 | 421 | Abnahme
14:15 | Sofia | POST /api/rooms/cmwvrejk9003nm1hbqc0rt1f0/status | 200 | 422 | fertig
14:15 | Sofia | POST /api/rooms/cmwvrejkg003pm1hblwppjcao/status | 200 | 424 | Zimmer beginnen
14:15 | Sofia | – Zimmerzeit | – | 424 | 36 Min (25×1 Wäsche+10 Weg+2 ×1 ±-2%) → fertig ca. 14:51
14:19 | Lucia | POST /api/rooms/cmwvrej9w001vm1hbq358yy51/status | 200 | 218 | fertig
14:19 | Lucia | POST /api/rooms/cmwvrejah0022m1hbm7atu0br/status | 200 | 225 | Zimmer beginnen
14:19 | Lucia | – Zimmerzeit | – | 225 | 58 Min (25×1.5 Wäsche+10 Weg+2 ×1 ±16%) → fertig ca. 15:17
14:24 | Sofia | POST /api/rooms/cmwvrejk9003nm1hbqc0rt1f0/status | 409 | 422 | fertig code=ALREADY_IN_STATUS
14:24 | Sofia | – (fertig fehlgeschlagen) | 409 | 422 | Zimmer losgelassen
14:24 | Sofia | – Zimmerzeit | – | 424 | 36 Min (25×1 Wäsche+10 Weg+2 ×1 ±-2%) → fertig ca. 15:00
14:26 | Supervisor | POST /api/rooms/cmwvrejk9003nm1hbqc0rt1f0/status | 200 | 422 | Abnahme
14:31 | Supervisor | POST /api/rooms/cmwvrej9w001vm1hbq358yy51/status | 200 | 218 | Abnahme
14:35 | Anna | POST /api/rooms/cmwvrejim002sm1hb15dhe5wf/status | 200 | 319 | fertig
14:35 | Anna | POST /api/rooms/cmwvrejiw002ym1hbbdqkbtnh/status | 200 | 325 | Zimmer beginnen
14:35 | Anna | – Zimmerzeit | – | 325 | 41 Min (25×1.5 Weg+2 ×1 ±5%) → fertig ca. 15:16
14:40 | Jana | POST /api/rooms/cmwvrejtj004fm1hbkcw7jrk7/status | 200 | 426 | fertig
14:40 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
14:40 | Jana | POST /api/rooms/cmwvrejkl003sm1hbkg1tibty/status | 200 | 431 | Zimmer beginnen
14:40 | Jana | – Zimmerzeit | – | 431 | 42 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±-9%) → fertig ca. 15:22
14:42 | Lucia | POST /api/rooms/cmwvrej9w001vm1hbq358yy51/status | 409 | 218 | fertig code=ILLEGAL_TRANSITION
14:42 | Lucia | – (fertig fehlgeschlagen) | 409 | 218 | Zimmer losgelassen
14:42 | Lucia | – Zimmerzeit | – | 225 | 58 Min (25×1.5 Wäsche+10 Weg+2 ×1 ±16%) → fertig ca. 15:40
14:43 | Anna | POST /api/rooms/cmwvrej89001dm1hbu3m4hmkj/status | 409 | 136 | fertig code=ALREADY_IN_STATUS
14:43 | Anna | – (fertig fehlgeschlagen) | 409 | 136 | Zimmer losgelassen
14:43 | Anna | – Zimmerzeit | – | 325 | 47 Min (25×1.5 Weg+2 Etage+5 ×1 ±5%) → fertig ca. 15:30
14:47 | Petra | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/status | 200 | 301 | fertig
14:47 | Petra | POST /api/rooms/cmwvrejl70041m1hbo5vyzvsa/status | 200 | 517 | Zimmer beginnen
14:47 | Petra | – Zimmerzeit | – | 517 | 42 Min (25×1 Wäsche+10 Weg+2 Etage+5 ×1 ±-1%) → fertig ca. 15:29
14:51 | Jana | POST /api/rooms/cmwvrejtj004fm1hbkcw7jrk7/status | 409 | 426 | fertig code=ALREADY_IN_STATUS
14:51 | Jana | – (fertig fehlgeschlagen) | 409 | 426 | Zimmer losgelassen
14:51 | Jana | – Zimmerzeit | – | 431 | 42 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±-9%) → fertig ca. 15:33
14:51 | Sofia | POST /api/rooms/cmwvrejkg003pm1hblwppjcao/status | 200 | 424 | fertig
14:51 | Sofia | POST /api/rooms/cmwvrejlr0048m1hbfvte6w38/status | 200 | 526 | Zimmer beginnen
14:51 | Sofia | – Zimmerzeit | – | 526 | 57 Min (25×1.75 Weg+2 Etage+5 ×1 ±13%) → fertig ca. 15:48
14:52 | Supervisor | POST /api/rooms/cmwvrejtj004fm1hbkcw7jrk7/status | 200 | 426 | Abnahme
14:55 | Petra | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/status | 409 | 301 | fertig code=ALREADY_IN_STATUS
14:55 | Petra | – (fertig fehlgeschlagen) | 409 | 301 | Zimmer losgelassen
14:55 | Petra | – Zimmerzeit | – | 517 | 42 Min (25×1 Wäsche+10 Weg+2 Etage+5 ×1 ±-1%) → fertig ca. 15:37
15:00 | Sofia | POST /api/rooms/cmwvrejkg003pm1hblwppjcao/status | 409 | 424 | fertig code=ALREADY_IN_STATUS
15:00 | Sofia | – (fertig fehlgeschlagen) | 409 | 424 | Zimmer losgelassen
15:00 | Sofia | – Zimmerzeit | – | 526 | 57 Min (25×1.75 Weg+2 Etage+5 ×1 ±13%) → fertig ca. 15:57
15:01 | Supervisor | POST /api/rooms/cmwvrejkg003pm1hblwppjcao/status | 200 | 424 | Abnahme
15:16 | Anna | POST /api/rooms/cmwvrejiw002ym1hbbdqkbtnh/status | 200 | 325 | fertig
15:16 | Anna | POST /api/rooms/cmwvrej6v000qm1hbg649puwv/status | 200 | 112 | Zimmer beginnen
15:16 | Anna | – Zimmerzeit | – | 112 | 27 Min (25×1 Weg+2 Etage+5 ×1 ±-15%) → fertig ca. 15:43
15:17 | Lucia | POST /api/rooms/cmwvrejah0022m1hbm7atu0br/status | 200 | 225 | fertig
15:17 | Lucia | POST /api/rooms/cmwvrejal0024m1hbk0k6xprl/status | 200 | 227 | Zimmer beginnen
15:17 | Lucia | – Zimmerzeit | – | 227 | 23 Min (25×1 Weg+2 ×1 ±-15%) → fertig ca. 15:40
15:22 | Jana | POST /api/rooms/cmwvrejkl003sm1hbkg1tibty/status | 200 | 431 | fertig
15:22 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
15:22 | Jana | POST /api/rooms/cmwvrejks003tm1hbldsvlw3i/status | 200 | 432 | Zimmer beginnen
15:22 | Jana | – Zimmerzeit | – | 432 | 37 Min (25×1 Weg+2 ×1.25 ±10%) → fertig ca. 15:59
15:29 | Petra | POST /api/rooms/cmwvrejl70041m1hbo5vyzvsa/status | 200 | 517 | fertig
15:30 | Petra | POST /api/rooms/cmwvrejiy0030m1hb3z8buubu/status | 200 | 327 | Zimmer beginnen
15:30 | Petra | – Zimmerzeit | – | 327 | 53 Min (45×1 Weg+2 Etage+5 ×1 ±1%) → fertig ca. 16:23
15:30 | Anna | POST /api/rooms/cmwvrejiw002ym1hbbdqkbtnh/status | 409 | 325 | fertig code=ALREADY_IN_STATUS
15:30 | Anna | – (fertig fehlgeschlagen) | 409 | 325 | Zimmer losgelassen
15:30 | Anna | – Zimmerzeit | – | 112 | 27 Min (25×1 Weg+2 Etage+5 ×1 ±-15%) → fertig ca. 15:57
15:32 | Supervisor | POST /api/rooms/cmwvrejah0022m1hbm7atu0br/status | 200 | 225 | Abnahme
15:33 | Jana | POST /api/rooms/cmwvrejkl003sm1hbkg1tibty/status | 409 | 431 | fertig code=ALREADY_IN_STATUS
15:33 | Jana | – (fertig fehlgeschlagen) | 409 | 431 | Zimmer losgelassen
15:33 | Jana | – Zimmerzeit | – | 432 | 37 Min (25×1 Weg+2 ×1.25 ±10%) → fertig ca. 16:10
15:37 | Supervisor | POST /api/rooms/cmwvrejkl003sm1hbkg1tibty/status | 200 | 431 | Abnahme
15:37 | Petra | POST /api/rooms/cmwvrejl70041m1hbo5vyzvsa/status | 409 | 517 | fertig code=ALREADY_IN_STATUS
15:37 | Petra | – (fertig fehlgeschlagen) | 409 | 517 | Zimmer losgelassen
15:37 | Petra | – Zimmerzeit | – | 327 | 53 Min (45×1 Weg+2 Etage+5 ×1 ±1%) → fertig ca. 16:30
15:40 | Lucia | POST /api/rooms/cmwvrejah0022m1hbm7atu0br/status | 409 | 225 | fertig code=ILLEGAL_TRANSITION
15:40 | Lucia | – (fertig fehlgeschlagen) | 409 | 225 | Zimmer losgelassen
15:40 | Lucia | – Zimmerzeit | – | 227 | 23 Min (25×1 Weg+2 ×1 ±-15%) → fertig ca. 16:03
15:40 | Lucia | POST /api/rooms/cmwvrejal0024m1hbk0k6xprl/status | 200 | 227 | fertig
15:40 | Lucia | POST /api/rooms/cmwvrejb60028m1hb3qccknvs/status | 200 | 231 | Zimmer beginnen
15:40 | Lucia | – Zimmerzeit | – | 231 | 27 Min (25×1 Weg+2 ×1 ±0%) → fertig ca. 16:07
15:44 | Anna | POST /api/rooms/cmwvrej6v000qm1hbg649puwv/status | 200 | 112 | fertig
15:44 | Anna | POST /api/rooms/cmwvrejbs002jm1hbp7tino1j/status | 200 | 309 | Zimmer beginnen
15:44 | Anna | – Zimmerzeit | – | 309 | 57 Min (25×1.5 Wäsche+10 Weg+2 Etage+5 ×1 ±5%) → fertig ca. 16:41
15:48 | Sofia | POST /api/rooms/cmwvrejlr0048m1hbfvte6w38/status | 200 | 526 | fertig
15:48 | Sofia | POST /api/rooms/cmwvrejlt0049m1hbgjntx3m3/status | 200 | 529 | Zimmer beginnen
15:48 | Sofia | – Zimmerzeit | – | 529 | 50 Min (25×1.75 Weg+2 ×1 ±8%) → fertig ca. 16:38
15:52 | Supervisor | POST /api/rooms/cmwvrejal0024m1hbk0k6xprl/status | 200 | 227 | Abnahme
15:57 | Anna | POST /api/rooms/cmwvrej6v000qm1hbg649puwv/status | 409 | 112 | fertig code=ALREADY_IN_STATUS
15:57 | Anna | – (fertig fehlgeschlagen) | 409 | 112 | Zimmer losgelassen
15:57 | Sofia | POST /api/rooms/cmwvrejlr0048m1hbfvte6w38/status | 409 | 526 | fertig code=ALREADY_IN_STATUS
15:57 | Sofia | – (fertig fehlgeschlagen) | 409 | 526 | Zimmer losgelassen
15:57 | Anna | – Zimmerzeit | – | 309 | 57 Min (25×1.5 Wäsche+10 Weg+2 Etage+5 ×1 ±5%) → fertig ca. 16:54
15:57 | Sofia | – Zimmerzeit | – | 529 | 50 Min (25×1.75 Weg+2 ×1 ±8%) → fertig ca. 16:47
15:59 | Jana | POST /api/rooms/cmwvrejks003tm1hbldsvlw3i/status | 200 | 432 | fertig
15:59 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
15:59 | Jana | POST /api/rooms/cmwvrejkz003wm1hbi8e99gy2/status | 200 | 435 | Zimmer beginnen
15:59 | Jana | – Zimmerzeit | – | 435 | 55 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±18%) → fertig ca. 16:54
16:03 | Lucia | POST /api/rooms/cmwvrejal0024m1hbk0k6xprl/status | 409 | 227 | fertig code=ILLEGAL_TRANSITION
16:03 | Lucia | – (fertig fehlgeschlagen) | 409 | 227 | Zimmer losgelassen
16:03 | Lucia | – Zimmerzeit | – | 231 | 27 Min (25×1 Weg+2 ×1 ±0%) → fertig ca. 16:30
16:07 | Lucia | POST /api/rooms/cmwvrejb60028m1hb3qccknvs/status | 200 | 231 | fertig
16:07 | Lucia | POST /api/rooms/cmwvrejb80029m1hbcabwb8fk/status | 200 | 232 | Zimmer beginnen
16:07 | Lucia | – Zimmerzeit | – | 232 | 32 Min (25×1 Weg+2 ×1 ±20%) → fertig ca. 16:39
16:10 | Jana | POST /api/rooms/cmwvrejks003tm1hbldsvlw3i/status | 409 | 432 | fertig code=ALREADY_IN_STATUS
16:10 | Jana | – (fertig fehlgeschlagen) | 409 | 432 | Zimmer losgelassen
16:10 | Jana | – Zimmerzeit | – | 435 | 55 Min (25×1 Wäsche+10 Weg+2 ×1.25 ±18%) → fertig ca. 17:05
16:12 | Supervisor | POST /api/rooms/cmwvrejks003tm1hbldsvlw3i/status | 200 | 432 | Abnahme
16:22 | Supervisor | POST /api/rooms/cmwvrejb60028m1hb3qccknvs/status | 200 | 231 | Abnahme
16:23 | Petra | POST /api/rooms/cmwvrejiy0030m1hb3z8buubu/status | 200 | 327 | fertig
16:30 | Regie | SIMON-KARTE 6 | – | – | angezeigt
16:30 | Regie | POST /api/sim/clock pause | 200 | – | –
16:30 | Regie | SIMON-KARTE 6 | – | – | angezeigt
16:30 | Regie | POST /api/sim/clock pause | 200 | – | –
16:30 | Regie | POST /api/sim/clock weiter | 200 | – | –
16:30 | Petra | POST /api/rooms/cmwvrejiy0030m1hb3z8buubu/status | 409 | 327 | fertig code=ALREADY_IN_STATUS
16:30 | Petra | – (fertig fehlgeschlagen) | 409 | 327 | Zimmer losgelassen
16:30 | Lucia | POST /api/rooms/cmwvrejb60028m1hb3qccknvs/status | 409 | 231 | fertig code=ILLEGAL_TRANSITION
16:30 | Lucia | – (fertig fehlgeschlagen) | 409 | 231 | Zimmer losgelassen
16:30 | Lucia | – Zimmerzeit | – | 232 | 32 Min (25×1 Weg+2 ×1 ±20%) → fertig ca. 17:02
16:47 | Sofia | POST /api/rooms/cmwvrejlt0049m1hbgjntx3m3/status | 200 | 529 | fertig
16:54 | Anna | POST /api/rooms/cmwvrejbs002jm1hbp7tino1j/status | 200 | 309 | fertig
16:54 | Anna | POST /api/rooms/cmwvrej7m0014m1hbdlbeooyi/status | 200 | 127 | Zimmer beginnen
16:54 | Anna | – Zimmerzeit | – | 127 | 45 Min (45×1 Weg+2 Etage+5 ×1 ±-13%) → fertig ca. 17:39
17:02 | Lucia | POST /api/rooms/cmwvrejb80029m1hbcabwb8fk/status | 200 | 232 | fertig
17:02 | Lucia | POST /api/rooms/cmwvrej92001lm1hbycl3hie9/status | 200 | 207 | Zimmer beginnen
17:02 | Lucia | – Zimmerzeit | – | 207 | 27 Min (25×1 Weg+2 ×1 ±0%) → fertig ca. 17:29
17:05 | Jana | POST /api/rooms/cmwvrejkz003wm1hbi8e99gy2/status | 200 | 435 | fertig
17:05 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
17:12 | Supervisor | POST /api/rooms/cmwvrejb80029m1hbcabwb8fk/status | 200 | 232 | Abnahme abgelehnt (Nacharbeit)
17:18 | Supervisor | POST /api/rooms/cmwvrejkz003wm1hbi8e99gy2/status | 200 | 435 | Abnahme
17:25 | Jana | – (Liste) | – | 214 | DND laut Liste – übersprungen
17:29 | Lucia | POST /api/rooms/cmwvrej92001lm1hbycl3hie9/status | 200 | 207 | fertig
17:29 | Lucia | POST /api/rooms/cmwvrejb80029m1hbcabwb8fk/status | 200 | 232 | Nacharbeit beginnen
17:29 | Lucia | – Zimmerzeit | – | 232 | 10 Min (Nacharbeit 10) → fertig ca. 17:39
17:30 | Regie | SIMON-KARTE 7 | – | – | angezeigt
17:30 | Regie | POST /api/sim/clock pause | 200 | – | –
17:30 | Regie | POST /api/sim/clock weiter | 200 | – | –
17:30 | Petra | GET /api/lists/housekeeper | 200 | – | –
17:30 | Petra | – Schichtende | – | – | offen in Liste: 2 (334, 302)
17:30 | Jana | GET /api/lists/housekeeper | 200 | – | –
17:30 | Jana | – Schichtende | – | – | offen in Liste: 3 (214, 210, 221)
17:30 | Sofia | GET /api/lists/housekeeper | 200 | – | –
17:30 | Sofia | – Schichtende | – | – | offen in Liste: 1 (428)
17:31 | Regie | POST /api/sim/clock pause | 200 | – | –
