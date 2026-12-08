# Inventur Frontend/Backend-Trennung (T1a, Schritt 0)

Stand: 08.12.2026 · Basis: `feature/f12b-dm-feedback` (13337db, 01.12.2026) — **nicht** `main` (siehe 7.)
Nur gelesen, nichts geändert.

## Kurzfazit
| Punkt | Zahl |
|---|---|
| API-Routen (`src/app/api/**/route.ts`) | **122** |
| davon mit Zod-Prüfung im Route-File | 60 (62 ohne) |
| Rollenprüfung | 106× `requireRole`, 20× `requireAuth`, Chat über `chatAuth`, Gast über `resolveGuestAccessBy*`, offen: `health`, `auth/*`, `i18n/default`, `sim/clock` (Token) |
| Seiten/Komponenten mit direktem Prisma-Import | **0** |
| Client-Dateien, die (auch über Umwege) Prisma/`next/headers` erreichen | **0** |
| Server-Seiten mit Server-Code-Import (`pageGuard`/`auth`/`guestServer`) | **25** (Liste unten) |
| Server Actions (`"use server"`) | **0** |
| Client-/Komponenten-Dateien, die `@/lib/*` importieren | **168** (reine Logik, i18n, UI-Helfer) |
| `src/lib`-Dateien gesamt / davon mit DB- oder Cookie-Zugriff | 217 / 81 |
| Socket.IO-Ereignisse | 23 Broadcast + 6 Chat |
| ESLint | **nicht installiert** (`npm run lint` = `next lint` ohne Konfiguration) |

## 1. API-Routen
Format: Pfad | Methoden | erkannte Prüfung | Anzahl Zod-Treffer.
```
/api/arrivals/[id] | PATCH, | requireRole(["front_office", "supervisor"]  | zod=7
/api/arrivals/conflicts | GET,POST, | requireRole(["front_office"]  | zod=2
/api/arrivals | GET,POST, | requireRole(["front_office", "supervisor"] requireRole(["front_office"]  | zod=8
/api/assignments/apply | POST, | requireRole(["supervisor"]  | zod=6
/api/assignments/day | GET, | requireRole(["supervisor"]  | zod=0
/api/assignments/plan | POST, | requireRole(["supervisor"]  | zod=6
/api/audit | GET, | requireRole(["supervisor"]  | zod=0
/api/auth/dev-login | GET,POST, |  | zod=3
/api/auth/login | POST, |  | zod=5
/api/auth/logout | POST, |  | zod=0
/api/auth/me | GET,PATCH, | requireAuth(  | zod=2
/api/autoplan/confirm | POST, | requireRole(["supervisor"]  | zod=7
/api/autoplan/propose | POST, | requireRole(["supervisor"]  | zod=4
/api/autoplan | GET, | requireRole(["supervisor"]  | zod=0
/api/chat/channels/[id]/messages | GET,POST, |  | zod=3
/api/chat/channels/[id]/read | POST, |  | zod=0
/api/chat/channels | GET, |  | zod=0
/api/chat/direct | POST, |  | zod=2
/api/chat/join | POST, |  | zod=2
/api/chat/messages/[id]/retract | POST, |  | zod=0
/api/chat/people | GET, |  | zod=0
/api/chat/review/[id] | GET, |  | zod=0
/api/chat/review | GET, |  | zod=0
/api/day-numbers | GET, | requireRole(["supervisor"]  | zod=0
/api/dayplan/merge | POST, | requireRole(["supervisor"]  | zod=2
/api/dayplan/override | POST, | requireRole(["supervisor"]  | zod=5
/api/dayplan | GET, | requireRole(["supervisor"]  | zod=0
/api/dm/attention | GET, | requireRole([]  | zod=0
/api/excursions/[id] | PATCH,DELETE, | requireRole(["concierge", "duty_manager"]  | zod=2
/api/excursions | GET,POST, | requireRole(["concierge", "front_office", "supervisor"] requireRole(["concierge", "front_office"]  | zod=6
/api/floor-plan | GET, | requireAuth(  | zod=0
/api/front-office/departures | GET, | requireRole(["front_office", "supervisor"]  | zod=0
/api/front-office/dnd | GET, | requireRole(["front_office", "supervisor"]  | zod=0
/api/guest-data/purge-status | GET, | requireRole(["supervisor"]  | zod=1
/api/guest-data/stays/[id]/purge | POST, | requireRole(["duty_manager"]  | zod=0
/api/guest-data/stays | GET, | requireRole(["duty_manager"]  | zod=0
/api/guest-requests/[id] | PATCH, | requireRole(["supervisor", "front_office"]  | zod=3
/api/guest-requests | GET, | requireRole(["supervisor"]  | zod=0
/api/guest/r/[roomCode]/[action] | POST, | resolveGuestAccessByRoomCode(roomCode  | zod=0
/api/guest/r/[roomCode]/status | GET, | resolveGuestAccessByRoomCode(roomCode  | zod=0
/api/guest/s/[stayToken]/[action] | POST, | resolveGuestAccessByStayToken(stayToken  | zod=0
/api/guest/s/[stayToken]/status | GET, | resolveGuestAccessByStayToken(stayToken  | zod=0
/api/handover | GET, | requireRole(["supervisor"]  | zod=0
/api/health | GET, |  | zod=0
/api/housekeepers/[id]/absent | POST, | requireRole(["supervisor"]  | zod=2
/api/housekeepers/[id] | PATCH, | requireRole(["supervisor"]  | zod=10
/api/housekeepers | GET, | requireRole(["supervisor"]  | zod=0
/api/i18n/[lang] | GET, | requireAuth(  | zod=0
/api/i18n/default | GET, |  | zod=0
/api/import/batches/[id]/apply | POST, | requireRole(["supervisor"]  | zod=0
/api/import/batches/[id]/reject | POST, | requireRole(["supervisor"]  | zod=0
/api/import/batches | POST, | requireRole(["supervisor"]  | zod=1
/api/import/layout | GET,PUT, | requireRole(["supervisor"]  | zod=3
/api/import/lists/[type] | DELETE, | requireRole(["supervisor"]  | zod=1
/api/import/plausibility | GET,POST, | requireRole(["supervisor"]  | zod=2
/api/import/sample | GET, | requireRole(["supervisor"]  | zod=0
/api/import/stale | POST, | requireRole(["supervisor"]  | zod=2
/api/import/status | GET, | requireRole(["supervisor"]  | zod=0
/api/internal/escalations | POST, | requireRole(["duty_manager"]  | zod=0
/api/internal/guest-data-purge | POST, | requireRole(["duty_manager"]  | zod=0
/api/internal/guest-data-retention | POST, | requireRole(["duty_manager"]  | zod=0
/api/internal/redistribution-check | POST, | requireRole(["supervisor"]  | zod=0
/api/learning | GET,PATCH,DELETE, | requireRole(["duty_manager"] requireRole(["supervisor"]  | zod=4
/api/lists/housekeeper | GET, | requireRole(["room_attendant"]  | zod=0
/api/lists/houseman | GET, | requireRole(["houseman", "supervisor"]  | zod=0
/api/lists/overview | GET, | requireRole([]  | zod=0
/api/lists/service | GET, | requireRole(["supervisor"]  | zod=0
/api/lists/supervisor | GET, | requireRole(["supervisor"]  | zod=0
/api/me/floors | GET, | requireAuth(  | zod=0
/api/notifications | GET,POST,PATCH, | requireAuth( requireRole(["supervisor"]  | zod=5
/api/planung/floors | GET,PUT, | requireRole(["supervisor"]  | zod=8
/api/planung/house | GET, | requireRole(["supervisor"]  | zod=0
/api/planung/houseman | PUT, | requireRole(["supervisor"]  | zod=3
/api/planung/team | GET,PUT, | requireRole(["supervisor"]  | zod=7
/api/planung/team/today | GET,POST, | requireRole(["supervisor"]  | zod=2
/api/priority | GET, | requireAuth(  | zod=0
/api/profile-suggestions/[id] | PATCH, | requireRole(["duty_manager"]  | zod=5
/api/profile-suggestions | GET, | requireRole(["duty_manager"]  | zod=1
/api/recurring-tasks/[id] | PATCH,DELETE, | requireRole(["supervisor", "houseman"]  | zod=2
/api/recurring-tasks | GET,POST, | requireRole(["supervisor", "houseman"]  | zod=6
/api/redistribution/[id] | POST, | requireRole(["supervisor"]  | zod=4
/api/redistribution | GET, | requireRole(["supervisor"]  | zod=0
/api/rooms/[id]/assign | POST, | requireRole(["supervisor"]  | zod=2
/api/rooms/[id]/checkout | POST,DELETE, | requireRole(["front_office", "supervisor"]  | zod=0
/api/rooms/[id]/defects | POST, | requireRole(["room_attendant", "supervisor", "engineering", "duty_manager  | zod=1
/api/rooms/[id]/detail | GET, | requireRole(["supervisor"]  | zod=0
/api/rooms/[id]/early-departure | POST, | requireRole(["front_office", "supervisor"]  | zod=0
/api/rooms/[id]/guest-access | POST, | requireRole(["supervisor"]  | zod=0
/api/rooms/[id]/late-checkout | PATCH, | requireRole(["front_office"]  | zod=2
/api/rooms/[id]/linen | POST, | requireRole(["supervisor"]  | zod=0
/api/rooms/[id]/move | POST, | requireRole(["supervisor"]  | zod=2
/api/rooms/[id]/notes/[noteId] | PATCH, | requireAuth(  | zod=2
/api/rooms/[id]/notes | GET,POST, | requireAuth(  | zod=5
/api/rooms/[id]/ooo | PATCH, | requireRole(["duty_manager"]  | zod=2
/api/rooms/[id]/rewind | POST, | requireRole(["room_attendant"]  | zod=0
/api/rooms/[id]/room-change | POST, | requireRole(["front_office", "supervisor"]  | zod=2
/api/rooms/[id]/status | POST, | requireAuth(  | zod=8
/api/rooms/[id]/traces/[traceId] | PATCH, | requireRole(["supervisor"]  | zod=2
/api/rooms/[id]/traces | POST, | requireRole(["supervisor"]  | zod=2
/api/rooms/blocked | GET, | requireRole(["duty_manager", "supervisor", "front_office", "engineering"]  | zod=0
/api/rooms/bulk-assign | POST, | requireRole(["supervisor"]  | zod=6
/api/rooms/bulk-status | POST, | requireAuth(  | zod=6
/api/rooms/guest-access | GET, | requireRole(["supervisor"]  | zod=0
/api/rooms/release-count | GET, | requireRole(["supervisor"]  | zod=0
/api/rooms/reorder | PATCH, | requireAuth(  | zod=4
/api/rooms/room-change-targets | GET, | requireRole(["front_office", "supervisor"]  | zod=0
/api/rooms | GET, | requireAuth(  | zod=1
/api/roomtasks/[id] | PATCH, | requireRole(["houseman", "supervisor", "duty_manager"]  | zod=4
/api/roomtasks | GET,POST, | requireAuth( requireRole(["supervisor", "duty_manager"]  | zod=5
/api/settings | GET,PATCH, | requireAuth( requireRole(["duty_manager"]  | zod=53
/api/sim/clock | GET,POST, |  | zod=10
/api/supervisor/feed | GET, | requireRole(["supervisor"]  | zod=0
/api/team/person/[id] | GET, | requireRole([]  | zod=0
/api/team/supervisors | GET, | requireRole(["supervisor"]  | zod=0
/api/traces/[id] | PATCH, | requireRole(["houseman", "supervisor"]  | zod=2
/api/uploads/[...path] | GET, | requireAuth(  | zod=0
/api/users/supervisors | GET, | requireRole(["duty_manager"]  | zod=0
/api/work/pause | POST, | requireAuth(  | zod=4
/api/workdata/me | GET, | requireRole(["room_attendant"]  | zod=0
/api/workdata | GET,PATCH, | requireRole(["supervisor"]  | zod=2
/api/workorders/[id] | PATCH, | requireRole(["engineering", "supervisor"]  | zod=3
/api/workorders | GET, | requireAuth(  | zod=0
```

## 2. Problemstellen für T2 (Seiten, die Server-Code nutzen)
Alle 25 sind Server Components (`page.tsx`), die vor dem Rendern die Rolle prüfen — kein Datenbankzugriff in Seiten.
- `requirePage()` aus `@/lib/pageGuard` (liest Cookie via `next/headers`): 22 Seiten unter `supervisor/*`, `duty-manager/*`, `front-office/*`, `houseman`, `attendant`, `engineering`, `concierge`, `chat`, `settings`, `floor-plan`, `import`, `planung`.
- `getSession()` aus `@/lib/auth`: `src/app/page.tsx` (Startseite leitet nach Rolle weiter).
- `@/lib/guestServer` (lädt Gastzugang aus DB): `src/app/g/r/[roomCode]/page.tsx`, `src/app/g/s/[stayToken]/page.tsx` — **einzige Seiten mit echtem DB-Lesen**.
Eigentliche T2-Arbeit: `src/lib` ist gemischt. 168 Client-Dateien nutzen reine Module (`i18n/*` 225×, `domain` 50×, `clock` 38×, `ui/*`, `dayplan/dayNumbers`, `planung/model`, …). Diese müssen nach `packages/shared` bzw. `apps/web`; die 81 DB-Module nach `apps/api`. Typ-Importe aus DB-Modulen (z. B. `planung/teamData`, `autoplan/types`) müssen vorher in Verträge wandern.

## 3. Socket.IO
- Kopplung: `server.js` startet Next (`app.getRequestHandler`) und Socket.IO (`path /socket.io`, `cors origin:true`) auf **einem** HTTP-Server; `globalThis.__io`.
- Anmeldung: `socketAuth.js` prüft Cookie `stayclean_session` (gleiches HS256-Geheimnis wie `src/lib/auth.ts`), Räume `role:<rolle>`, `user:<id>`, Chat-Räume per `joinChatRooms`.
- Senden nur über `src/lib/realtime.ts`: `broadcast(event)` → Rollen laut `EVENT_ROLES`, Gastnamen nur für supervisor/front_office/duty_manager, `guestAccessCode`/`stayToken` immer entfernt; `emitTo(room)` für Chat.
- Ereignisse: `room:update` (18 Sender), `notification:new` (29), `roomtask:update`, `dayplan:updated`, `trace:update`, `assignments:applied`, `guestrequest:new|update`, `arrival:update`, `route:reordered`, `excursion:update`, `workorder:update`, `work:pause`, `user:floors`, `room:status`, `redistribution:new`, `planning:floors`, `note:new|update`, `import:applied|deleted`, `clock:update`, `attendant:location`; Chat: `chat:message|receipt|retracted|channels|read`.
- Empfänger: 37 Client-Dateien über `useSocket`.
- server.js ruft zusätzlich 4 Ticker per `fetch(127.0.0.1/api/internal/...)`: escalations (1 min), guest-data-retention, guest-data-purge, redistribution-check (10 min) + `sim/clock` beim Start.

## 4. Auth
- Eigene Lösung mit `jose`: JWT HS256, 12 h gültig, Inhalt `sub`=userId, `name`, `role` (Zod `RoleSchema`).
- Cookie `stayclean_session` (httpOnly), gelesen über `next/headers` (`getSession`), Login `POST /api/auth/login` (bcrypt), Logout, Dev-Login nur mit `ALLOW_DEV_LOGIN`.
- Keine Next-Middleware; Schutz pro Seite (`requirePage`) und pro Route (`requireRole`, duty_manager immer erlaubt).
- Geheimnis `AUTH_SECRET`; ohne Wert in Produktion zufällig pro Start (alle abgemeldet nach Neustart).
- Für T3 wichtig: Cookie hat heute keine `Domain` → für `app.`/`api.stayclean.de` muss `Domain=.stayclean.de` + CORS mit `credentials` kommen.

## 5. Offline/PWA
- `public/sw.js`: cacht nur statische Dateien (`stayclean-static-v2`, Stale-While-Revalidate). Nie API, nie Seiten-HTML, kein Nachsenden.
- Nachsenden passiert in der App: `src/lib/offline/actionQueue.ts` (localStorage, Reihenfolge strikt), genutzt von `useOfflineQueue` (Housekeeper `attendant/view.tsx`, `NoteThread`) und `useGuestOfflineQueue` (Gast). Queue speichert **relative URLs** → bei getrennter API-Adresse in T2/T3 auf Basis-URL umstellen.

## 6. Railway / Umgebung (nur Namen)
- `railway.json`: Nixpacks, Build `npm run build:railway` (Postgres-Schema), Start `npm run start:railway` = `scripts/railway-boot.sh` (**`prisma db push --accept-data-loss`**) + Seed (`SEED_MODE=if-empty`) + Demo-User + `reset-day-data` + `server.js`; Healthcheck `/api/health`.
- `RAILWAY_SERVICE_NAME`, `RAILWAY_ENVIRONMENT_NAME` (nur `src/lib/clock.ts`: Simulationsuhr auf Prod gesperrt).
- Env: `DATABASE_URL`, `AUTH_SECRET`, `INTERNAL_TICKER_SECRET`, `PORT`, `NODE_ENV`, `ALLOW_DEV_LOGIN`, `SEED_MODE`, `RESET_DAY_DATA_ONCE`, `SIMULATION_MODE`, `SIM_CONTROL_TOKEN`, `SIM_*`, `ENABLE_STYLEGUIDE`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `TRANSLATION_PROVIDER`.

## 7. Morgenplanung / Branch-Lage (Konfliktrisiko)
- `main` steht auf 23.10.2026 (PR #39). Die echte Arbeitslinie ist eine Kette gestapelter Branches, **nie nach `main` gemergt**: `fix/import-count-v1` → … → `design/glass` → F1–F12 → `feature/f12b-dm-feedback` (= `fix/basis-simulation-v2`, 01.12.). Abstand zu `main`: 214 Commits, 865 Dateien.
- Einen eigenen „Morgenplanung"-Branch gibt es nicht; Morgenplanung (Import, `/planung`, Listen, Autoplan) steckt in dieser Kette.
- Nicht in der Kette: `test/simulation-v3` (6 Commits, nur Sim-Dateien), `feature/f9-gegenpruefung` (1 Commit), `test/simulation-v2`, `claude/elevenlabs-agent-deploy-*` (PR #69 offen gegen main).
- T1a legt nur neue Dateien an → praktisch konfliktfrei. T1b/T2 verschieben `src/lib`, `src/app/api`, `server.js` → kollidieren mit **jeder** Änderung an der Arbeitslinie. Darum vor T1b: Kette nach `main` mergen und Feature-Stopp.

## 8. Aufwand T2 + Risiken
- Empfehlung: T2 in **drei** Prompts: T2a `src/lib` aufteilen (rein → shared, DB → api), Typ-Importe auf Verträge; T2b API-Routen + Ticker in `apps/api` (eigener Node-Server, Next-Route-Handler → Router), T2c Seiten-Schutz (25 Seiten) + Gastseiten auf API-Aufrufe.
- Risiken: (1) 122 Route-Handler nutzen Next-APIs (`NextResponse`, `cookies()`) → Umbau oder API bleibt vorerst Next-App; (2) Offline-Queue mit relativen URLs; (3) Cookie/CORS über zwei Subdomains; (4) `db push --accept-data-loss` beim Boot widerspricht der Projektregel „nur additive Migrationen" — vor Sliplane klären; (5) 62 Routen ohne Zod im Route-File → Verträge fehlen dort ganz.
