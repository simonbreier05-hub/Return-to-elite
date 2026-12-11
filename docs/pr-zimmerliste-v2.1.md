# PR-Entwurf: feature/zimmerliste-v2.1 → design/glass

> Nicht angelegt. Hinweis: Der Branch ist am 13.11.2026 um 10:16 bereits lokal per `--no-ff` in `design/glass`
> gemergt und gepusht worden (`ca0d60c`, `gh` war nicht installiert). Ein PR `feature/zimmerliste-v2.1 → design/glass`
> zeigt daher keinen Diff mehr. Der Text taugt als Nachweis-PR (Commit `438ef27`) oder für den späteren PR `design/glass → main`.

## Titel

Zimmerliste v2.1: Credit je Zimmer, aktiv/inaktiv, Sync mit dry-run (additiv)

## Beschreibung

Offizielle Zimmerliste v2.1 (Stand 12.11.2026) als einzige Quelle für den Zimmerstamm:
**145 Zimmer, Summe 170 Credits, Etagen 32/36/33/26/18, 307 nicht aktiv.**

### Änderungen
- **Schema (additiv, beide Schema-Dateien):** `Room.credit Float?` (Credit je Zimmer), `Room.active Boolean @default(true)`.
  Keine Spalte entfernt; `db push` beim Railway-Start meldete nur `ADD COLUMN`.
- **Liste:** `src/lib/rooms/roomList.ts` (145 Einträge, Kategorie → `RoomType`: CLK/DLK → CLASSIC, Junior Suite → JUNIOR_SUITE,
  Suite/Deluxe Suite → SUITE, Präsidentensuite → PENTHOUSE) + reiner Abgleich `planRoomListSync`.
- **Sync:** `src/lib/rooms/roomListSync.ts` + `npm run rooms:sync`
  - Standard = dry-run (neu/geändert/deaktiviert), `--backup` sichert die Tabelle Room als JSON, `--apply` schreibt
  - legt fehlende Zimmer an, setzt Etage/Typ/Credit, **deaktiviert** Zimmer außerhalb der Liste — löscht nie
  - `--apply` nur gegen Preview-Host oder lokale SQLite (Produktions-Host → Abbruch)
- **Credits:** `computeRoomCredit` nimmt `Room.credit` vor dem Kategorie-Wert (Autoplan, Listen, Grundriss, Supervisor-Hub).
- **Ausblenden:** `/api/rooms` und `/api/floor-plan` liefern nur aktive Zimmer.
- **Seed:** ruft denselben Sync nach dem Anlegen der Zimmer (nur bei leerer DB; Railway überspringt ihn bei befüllter DB).
- Test `tests/roomList.test.ts`, Eintrag in `CLAUDE.md`.

### Preview (13.11.2026)
- dry-run mit Backup (145 Zeilen), danach `--apply`: 15 neu, 130 geändert, 15 deaktiviert
  (107, 108, 307, 501, 504, 507–512, 516, 520, 527, 528).
- Browser-Prüfung: 145 aktive Zimmer, Etagen 32/36/33/26/18, Summe 170, 304 = 3,5 · 101 = 2 · 302 = 1,75, 307 nicht aktiv,
  Grundriss/Haus ohne Fehler, Demo-Pfad (Gast-Vorschau 301) lädt.

### Tests
- Typecheck + `next build` grün, `tests/roomList.test.ts` + `tests/roomCredit.test.ts` grün.
- Bereits vor diesem Commit rot (identisch auf `b3b69c5`, Ursache Umgebung/Datum, nicht diese Änderung):
  `guestDataPurge.integration` (3), `guestServer` (1), `ui/designTokens` (Ladefehler).

### Bekannte Grenzen / Folgeschritte
- 7 Zimmer der Liste haben noch keinen gezeichneten Platz im Grundriss-Stamm `hotelDeRome.ts`
  (302, 426, 429, 430, 525, 531, 532); 307 steht dort noch. Grundriss-Zeichnung separat nachziehen.
- Tagespläne, die vor dem Sync entstanden sind, enthalten neue Zimmer erst nach dem nächsten Import/Merge;
  ein inaktives Zimmer (307) kann in einem alten Tagesplan noch stehen.
- Bisherige Zimmertypen (z. B. aus der Opera-Zuordnung) werden durch die Kategorie der Liste ersetzt.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
