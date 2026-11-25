# Befunde roh (Kandidaten, vom Runner)

Sim-Zeit | Schwere-Vorschlag | Beobachtung | Route
---|---|---|---
09:00 | mittel | Credit-Spanne Vollzeit 6.25 > 1,5 | GET /api/lists/housekeeper
11:30 | hoch | VIP 430 um 11:30 nicht bezugsfertig (Status IN_PROGRESS) | GET /api/rooms
11:45 | mittel | DND „2 Stunden“ (214, 09:30) ist um 11:45 noch aktiv – läuft nicht ab | GET /api/rooms

<!-- neuer Lauf 2026-11-25T14:59:21.914Z -->
14:24 | niedrig | Sofia: Fehlerstatus 409 code=ALREADY_IN_STATUS Zimmer 422 (fertig) | POST /api/rooms/cmwvrejk9003nm1hbqc0rt1f0/status
14:42 | niedrig | Lucia: Fehlerstatus 409 code=ILLEGAL_TRANSITION Zimmer 218 (fertig) | POST /api/rooms/cmwvrej9w001vm1hbq358yy51/status
14:43 | niedrig | Anna: Fehlerstatus 409 code=ALREADY_IN_STATUS Zimmer 136 (fertig) | POST /api/rooms/cmwvrej89001dm1hbu3m4hmkj/status
14:51 | niedrig | Jana: Fehlerstatus 409 code=ALREADY_IN_STATUS Zimmer 426 (fertig) | POST /api/rooms/cmwvrejtj004fm1hbkcw7jrk7/status
14:55 | niedrig | Petra: Fehlerstatus 409 code=ALREADY_IN_STATUS Zimmer 301 (fertig) | POST /api/rooms/cmwvrejbj002fm1hb18hm7khk/status

<!-- Hinweis Regie: Die 409-Zeilen ab 14:24 entstanden nach dem Runner-Neustart (Speichermangel, Sim 14:02): der neue Runner kannte laufende Zimmer nicht und meldete sie doppelt fertig → vermutlich Runner-Artefakt, kein App-Befund. -->

## Regie-Beobachtungen (Regie-Agent, live mit Simon)

- Sim ~07:20: Supervisor-Zuweisung im Etagen-Schritt nur über Name→Etage (FloorTeamStep.tsx:120 disabled={!activePerson}), Bedienproblem.
- Sim ~08:40: „Zusätzliches Personal anfordern“ (translations.ts:2741 staffingRequestStaff) ist in keiner Komponente eingebaut.
- Sim 09:00: Etage 5: roomList.ts:139–156 = 18 Zimmer = Live /api/rooms; Grundriss hotelDeRome.ts:130 nur 15 (525, 531, 532 fehlen); Banner unconfirmedFloors [5] (hotelDeRome.ts:158) veraltet.
- Sim ~09:20: Team-Auswahl hat 3 SUP gewählt (Amara, Lukas, Sofia; /api/planung/team selected.sup=3), Simon hat nur 2 eingeplant (Etagen: Amara 1/3/5, Lukas 2/4, Sofia keine). Sofia hat laut Simon frei → steht trotzdem als gewählt.
- Sim 09:30: DND 214 (Gast) ist auf dem Server aktiv (guestDndActive=true). DM-Kachel „DND-Zimmer“ zählt nur Personal-DND: glance.ts:81 (status BLOCKED+DND); Gast-DND fließt nur in dndBlocked (Supervisor-Variante, TodayAtAGlance.tsx:188–190). Zusätzlich hört die DM-Seite nicht auf guestrequest:new (view.tsx:99–112), also auch kein Refetch.
- Sim ~10:50: Frühere Anreise 430 als DM nicht eintragbar: PATCH /api/arrivals/[id] nur front_office+supervisor (src/app/api/arrivals/[id]/route.ts:29); Supervisor darf nur neededNow (Z. 35). Editor nur in front-office/supervisor-View. Runner-Automatik würde als DM ebenfalls 403 bekommen (runner.ts:324).
- Sim 11:09: Regie-Eingriff als Lukas: 430 neededNow=true (PATCH 200). ETA bleibt 15:00 (Supervisor darf ETA nicht ändern). Runner-Sim-Supervisor reagiert nicht auf Chat → Lücke im Runner, kein App-Befund.
- Sim 13:39: Simon Gesamteindruck R3: DM fühlt sich nicht eingebunden → Nachbesprechung nach Tag 1. Gedanken vorbereiten: DM-Lagebild (Live-Board als DM-Start), Supervisor-Aktivitäten-Feed, Gast-Anfragen/DND beim DM, Eskalations-Warnungen (VIP/ETA, Rückstand), DM-Rechte (ETA/Priorität), Team-Status (wer ist im Dienst).
- Sim ~14:10 Simon F: "Keiner der HK hat sich zur Pause gemeldet." Fakt: 6 Pausen liefen (12:00–13:45, POST /api/work/pause BREAK, 200). Server sendet broadcast("work:pause") (src/lib/work/pauseData.ts:84) und PauseBadge nur in Zimmerzeilen (RoomRowView.tsx:123). DM-Startseite zeigt keine Personen-Pause / kein Team-Status → Sichtbarkeitsbefund (Pause hängt am Zimmer, nicht an der Person).
- Sim 16:30 Karte 6: 36 offen (Anna3 Petra3 Lucia2 Sena2 Jana4 Tim3). Tim seit 13:00 weg, 3 Zimmer (204/530/533) verwaist. Simon R3: Tim für DM nicht sichtbar, Umverteilen nicht schlüssig. Simon glaubt, Jana arbeitet nicht – laut Protokoll arbeitet Jana (432 fertig 15:59, 435 seit 15:59) → Sichtbarkeitsbefund (DM sieht HK-Aktivität nicht). Runner-Artefakt: 16:10 Jana 409 ALREADY_IN_STATUS 432 (Runner meldete doppelt fertig) – kein App-Befund.
- Anreise-Prüfung (Sim ~16:45, GET /api/arrivals als DM): 22 Anreisen. 9 CHECKED_IN (alle Etage 2/4 = Lukas). 12 CLEAN nie abgenommen (Etagen 1/3/5 = Amara) – davon 8 ETA bereits vorbei (323 13:00, 131/523 13:15, 324 13:45, 114 14:45, 535 15:00, 518 15:15, 111 16:15); VIP 329 ETA 17:00 CLEAN. 229 (ETA 18:15) noch DIRTY. readyForArrival=0.
  Ursache Sim: Runner spielt nur Supervisor Lukas (runner.ts:134, akteure.ts:98 GET /api/rooms floor-scoped → nur Et. 2/4). Amara (Et. 1/3/5) unbespielt → Simulationslücke, Runner-Fix für Tag 2.
  App-Befunde: (a) ETA_AT_RISK nur 1× bei 90 Min, nie Eskalation bei ETA überschritten – gleicher dedupeKey (src/lib/escalations.ts:117 + :36-37), targetRole supervisor (:109). (b) RELEASE_QUEUE_BACKLOG (bis 37 Zimmer) nur Hauszahl, nicht je Etage/Supervisor – DM erkennt nicht, dass ein Supervisor ausfällt. (c) DM darf INSPECTED setzen (status/route.ts:11), aber keine Anreise-Freigabeliste nach ETA. (d) BEHIND_PLAN meldete Restarbeit 24–27 h vs. Kapazität 3–9 h – Simon hat diese Meldungen nicht wahrgenommen (Sichtbarkeit).

## Zustand Tagesende (Regie)
- Sim 17:31: INSPECTED 75 · CLEAN 38 (nicht freigegeben) · DIRTY 30 · IN_PROGRESS 2. Maria Silva (krank seit 07:40) hat am Abend noch 8 Zimmer zugeteilt. Tim (Schichtende 13:00) seine Zimmer 204/530/533 verwaist bzw. umgehängt – siehe zustand-ende.json.

## Protokollagent (bis Sim 14:02)
Siehe befunde-roh-protokollagent.md (17 Kandidaten).
- Regie-Korrektur nach Tagesende: Simons „Joanna“ (16:30) = Rolle Tim (lib/hk.ts:27), nicht Jana; Simon lag richtig. Alter Runner lief ab 14:02 verwaist parallel weiter (bestätigt per Prozessliste, beendet).
