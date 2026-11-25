# Ist-Stand vor Simulation v3 (24.11.2026, nur gelesen)

## 0 Branches
- main 55b836d | design/glass 602a58b | fix/basis-simulation-v2 lokal 3911e63, origin 29a63cf (2 Doku-Commits e7e7dbb, 3911e63 nicht gepusht)
- feature/f1–f8, s1-live-kanal, ui-feedback, design-rest, nachtrag: je 0 Commits fehlen in fix/basis-simulation-v2
- Beleg: Merge 2a334ca (S1), Merge 29a63cf (F1–F8 + UI-Feedback + Design-Rest + Nachtrag, OK Simon 20.11.)
- F9 (feature/f9-gegenpruefung, A1–A7): 5 Commits NICHT in Basis, Status „offen“ in 00_Reihenfolge_v1.2
- design/glass..fix/basis = 76, main..fix/basis = 189 Commits: Basis ist weder in design/glass noch in main
- Preview baut aber direkt von fix/basis-simulation-v2 (Railway-Quelle), nicht von design/glass

## 1 Befunde (tests/simulation/befunde.test.ts auf fix/basis-simulation-v2)
- 16/16 grün, kein `it.fails` mehr übrig

| Befund | Status | Beleg |
|---|---|---|
| K1, K3 | behoben | F1, Test grün |
| K2 | behoben | S1, Test grün + live: Socket ohne Cookie = UNAUTHORIZED |
| H4 | behoben | F2, Test grün |
| H7 | behoben | F3, Test grün |
| H11 | behoben | F4, Test grün |
| M2 | behoben | F5, Test grün |
| M14 | behoben | F7, Test grün |
| B7 | galt schon | Test grün |
| A1–A7 (Gegenprüfung) | offen | nur auf feature/f9-gegenpruefung |

## 2 Simulationsfähigkeit
- Lokal: `npm run dev` startet (SQLite), /api/health = ok, rooms 139 (Entscheidung sagt 145), /login 200
- Railway StayClean-preview: Commit 29a63cf, SUCCESS 20.11. 11:53, Branch fix/basis-simulation-v2. Railway CLI fehlt lokal, Abfrage per MCP
- Socket.IO: Anmeldung nötig (socketAuth.js prüft JWT-Cookie `stayclean_session` im Handshake)
- Skript-Login: POST /api/auth/dev-login {email} (nur außerhalb Production oder mit ALLOW_DEV_LOGIN), Cookie aus Set-Cookie als `extraHeaders.cookie` an socket.io-client. Live getestet: verbunden
- Achtung: ui-daemon.mjs:219 hört absichtlich ohne Cookie mit (v2-Leckmessung), wird jetzt abgewiesen
- Seed (prisma/demoUsers.ts): DM, 3 Supervisor, 10 HK, Hausmann, Techniker, FO, Concierge, Gast. Alle HK hkLevel 2 (Default). Level 1/3 setzt das Drehbuch per UI
- Reset Test-DB: `node scripts/simulation/setup-db.mjs --force` (frische SQLite + Seed + Uhr-Trigger), getestet ok. Preview: nur RESET_DAY_DATA_ONCE (einmalig)
- scripts/simulation/ vorhanden (server, clock, ui-daemon, ui, messen, drehbuch, opera-Generator); Opera-PDFs tests/simulation/opera/tag-1..5 vorhanden; Playwright + Chromium installiert

Bereit für Simulation v3: ja (Stand S1–F8; F9 nicht enthalten)
Blocker: kein technischer; offen ist nur, ob F9 (A1–A7) vorher in die Basis soll, plus Push der 2 Doku-Commits
Empfohlene Umgebung: lokal, weil Sim-Skripte eigene Test-DB und Test-Uhr brauchen und Preview-Daten unberührt bleiben
