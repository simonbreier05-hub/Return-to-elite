# Befunde Simulation v3, Tag 1

- **Lauf:** Simulation v3, Tag 1 (Simon als Duty Manager live, übrige Rollen über den Runner `scripts/simulation/v3`)
- **Datum:** 25.11.2026, Sim-Zeit 07:00 bis 17:31
- **Quellen:** `simon-feedback.md`, `protokoll.md`, `befunde-roh.md`, `befunde-roh-protokollagent.md`, `messwerte.md`, `zustand-ende.json`, Abgleich mit `docs/simulation/Fehlerbericht_Simulation_v2.md`. Jeder Code-Beleg wurde im Worktree `sim-v3` selbst geöffnet.
- **Befunde (App):** 15. Davon 1 kritisch, 4 hoch, 8 mittel und 2 niedrig.
- **Simulationslücken (Runner):** 7.
- **Hinweis Runner-Neustart:** Um Sim 14:02 wurde der Runner wegen Speichermangel neu gestartet (Marker „neuer Lauf“ in `simon-feedback.md`, geschrieben von `scripts/simulation/v3/lib/basis.ts:108`). Der Protokollagent hat nur bis 14:02 ausgewertet. Für die Zeit danach stützt sich dieser Bericht auf `protokoll.md`, `zustand-ende.json` und Simons Schlussnoten (17:30). Dazu kommt ein Messwert-Verlust (siehe S05).
- **Paralleler Runner (bestätigt, s. S04):** Nach 14:02 liefen zwei Runner gleichzeitig; Zahlen nach 14:02 mit Vorsicht lesen.
- **Namen:** Runner-Rollen ↔ App-Namen laut `scripts/simulation/v3/lib/hk.ts:21-27`: Anna = Aylin Kaya, Jana = Elena Popescu, Tim = Joanna Kowalska (Azubi, bis 13:00), Sofia = Sena Demir.
- **Gästenamen:** Dieser Bericht nennt keine Gästenamen, nur Zimmernummern. Personalnamen sind genannt.
- **Zeitangaben:** Sim-Zeit in Berlin-Zeit. Die Zeiten in `zustand-ende.json` stehen in UTC (+1 h).

## Übersicht

| ID | Schwere | Titel | v2-Abgleich | App/Sim |
|---|---|---|---|---|
| V3-A1-01 | critical | Überfällige Anreisen bleiben unfreigegeben, ohne Warnung an den DM | bekannt (M11), Kern nicht behoben | App (vom Runner offengelegt) |
| V3-A1-02 | high | Zimmer einer krank gemeldeten Kraft bleiben den ganzen Tag liegen | neu (Folge von H11/H14) | App |
| V3-A1-03 | high | Kein persönliches Schichtende: Zimmer des Azubis nach 13:00 verwaist und für den DM unsichtbar | neu | App |
| V3-A1-04 | high | DM kann Ankunftszeit, früheren Check-in und „sofort nötig“ in der Oberfläche nicht setzen | neu | App |
| V3-A1-05 | high | Gastwünsche erreichen den DM nicht und bleiben unbearbeitet | neu (Nachbar von H14) | App |
| V3-A1-06 | medium | Gast-„Bitte nicht stören“ (2 Stunden) läuft nie ab | neu | App |
| V3-A1-07 | medium | DND-Kachel des DM zählt Gast-DND nicht und aktualisiert sich nicht | neu | App |
| V3-A1-08 | medium | Pausen sind für den DM nicht sichtbar, überzogene Pausen ohne Warnung | bekannt (Niedrig Nr. 10) | App |
| V3-A1-09 | medium | Freigabe-Rückstau-Meldung nur hausweit und nur an Supervisoren | bekannt (Niedrig Nr. 5) | App |
| V3-A1-10 | medium | „Zusätzliches Personal anfordern“ ist nirgends eingebaut | neu | App |
| V3-A1-11 | medium | DM sieht Supervisor-Tätigkeit und Planverzug nicht | neu (Regressions-Verdacht zu M1, s. u.) | App |
| V3-A1-12 | medium | Live-Board nur über die Tagesplanung erreichbar | neu | App |
| V3-A1-13 | medium | Supervisor-Zuweisung im Etagen-Schritt nicht auffindbar | neu | App |
| V3-A1-14 | low | Plan-Hinweis „hat 12 Zimmer, Ziel 13–14“ zeigt eine falsche Zahl | neu | App |
| V3-A1-15 | low | Veralteter Etage-5-Hinweis auf der DM-Startseite | neu | App |
| V3-A1-S01 bis S07 | – | Simulationslücken (Runner) | – | Sim |

---

## Befunde

### V3-A1-01 · critical · Überfällige Anreisen bleiben unfreigegeben, ohne Warnung an den DM

- **Beobachtung:** Endstand 17:31 (DM-Sicht):
  - 11 Anreise-Zimmer sind gereinigt (CLEAN), aber nie geprüft oder freigegeben worden, obwohl ihre Ankunftszeit schon vorbei ist: 323 (13:00), 131 und 523 (13:15), 324 (13:45), 114 (14:45), 535 (15:00), 518 (15:15), 111 (16:15), VIP 329 (17:00), 122 und 522 (17:15).
  - Dazu kommen 525 (19:15, CLEAN) und 229 (DIRTY, 18:15).
  - Alle 9 eingecheckten Anreisen liegen auf Etage 2 oder 4. Auf den Etagen 1, 3 und 5 wurde keine einzige Anreise freigegeben.
  - VIP 430 ist um 11:30 angekommen und wurde erst um 12:46 eingecheckt, also 76 Minuten später. Die ETA steht bis zum Schluss auf 15:00.
- **Simon:**
  - 17:27, Reibung 3: „Anreisen werden nicht freigegeben, keine Warnung beim DM, viele Zimmer gehen durch Unübersichtlichkeit unter.“
  - 11:30, Reibung 3: „Keine Warnung, dass VIP-Zimmer 430 nicht rechtzeitig fertig wird …“
- **Code-Beleg:**
  - `src/lib/escalations.ts:97-120`: „Anreise gefährdet“ (ETA_AT_RISK) geht mit `targetRole "supervisor"` (`:109`) an den Supervisor. Der Schlüssel `ETA_AT_RISK:${arrival.id}` (`:117`) und `notifyOnce` (`:36-37`) lassen die Meldung nur einmal je Anreise zu. Ist die Ankunftszeit überschritten, kommt keine zweite Meldung, und an den DM geht nie eine.
  - `src/lib/notify/dmAlerts.ts:89-94`: Der VIP-Verzugsalarm an den DM feuert erst bei der Freigabe nach der ETA. Wird ein Zimmer nie freigegeben, kommt nie ein Alarm.
  - `src/app/api/notifications/route.ts:20-22`: Der DM sieht die Supervisor-Meldungen zwar mit, aber nichts richtet sich an ihn.
- **v2-Abgleich:** bekannt (M11 „Anreise gefährdet nur einmal je Anreise“). In v2 ist M11 als behoben markiert. Die Einmal-Meldung pro Anreise besteht laut `escalations.ts:117` aber weiter, und eine Eskalation an den DM gibt es nicht.
- **Schwere:** critical. Ankommende Gäste, darunter ein VIP, stehen vor nicht freigegebenen Zimmern, und die oberste Ebene erfährt es nicht.
  - Auslöser in diesem Lauf war der fehlende Supervisor für die Etagen 1, 3 und 5 (S01). Der Ausfall einer Supervisorin ist im Betrieb aber realistisch, und die App fängt ihn nicht ab.
- **Lösungsrichtung:** Überfällige oder unfreigegebene Anreisen wiederholt und ab ETA an den DM eskalieren.

### V3-A1-02 · high · Zimmer einer krank gemeldeten Kraft bleiben den ganzen Tag liegen

- **Beobachtung:** Maria Silva ist krank gemeldet. Bei Sim-Ende hält sie noch 8 Zimmer, alle DIRTY: 304, 308, 311, 312, 314, 315, 317 (Late Check-out) und 318. Niemand hat sie umverteilt.
- **Simon:**
  - Kein eigenes Zitat zu Maria.
  - 16:30, Reibung 3: „Umverteilen generell nicht schlüssig.“
  - 17:30, Top-Reibung 3: „Meldungen … gehen unter“.
- **Code-Beleg:**
  - `src/lib/autoplan/service.ts:278-294`: `setAbsent` ruft nur `alertSick` auf.
  - `src/lib/notify/dmAlerts.ts:41-57`: Es kommt eine einzige STAFF_SICK-Meldung je Tag, ohne Erinnerung.
  - `src/lib/autoplan/service.ts:191-193`: Einen Umverteilungsvorschlag gibt es nur bei `redistributeOnAbsence=1`. Sonst bleiben die Zimmer bei der kranken Kraft.
- **v2-Abgleich:** neu. In v2 waren H11 (Krankmeldung geht verloren) und H14 (DM erfährt nichts) die Themen, beide behoben. Jetzt kommt die Meldung an, aber die Zimmer bleiben verwaist.
- **Hinweis:** Dass es keinen automatischen Umverteilungs-Vorschlag gibt, ist eine bewusste Entscheidung (Planung L1, „Supervisor verteilt von Hand“). Befund ist deshalb nicht der fehlende Vorschlag, sondern dass nach der einen Meldung nichts mehr an die liegenden Zimmer erinnert.
- **Schwere:** high. Acht Zimmer bleiben ungereinigt, darunter ein Late Check-out, und es gibt keinen zweiten Hinweis.
- **Lösungsrichtung:** Bei Krankmeldung die offenen Zimmer sichtbar als „verwaist“ führen und bis zur Umverteilung erneut melden.

### V3-A1-03 · high · Kein persönliches Schichtende: Zimmer des Azubis nach 13:00 verwaist und für den DM unsichtbar

- **Beobachtung:**
  - Tim (Runner-Rolle, in der App Joanna Kowalska, AZUBI, Schicht 09–13) bekam 7 Zimmer.
  - Bei Sim-Ende sind 204 und 533 bei ihr noch DIRTY. 530 wurde an Lucia verschoben und ist ebenfalls DIRTY.
  - Simon fand die Kraft in der DM-Sicht nicht.
- **Simon:** 16:30, Reibung 3: „Tims Zimmer lassen sich nicht umverteilen – Tim ist für mich als DM gar nicht sichtbar. Umverteilen generell nicht schlüssig.“
- **Code-Beleg:**
  - `prisma/schema.prisma:19-68` (Modell `User`): Es gibt kein Feld für persönlichen Schichtbeginn oder persönliches Schichtende. Es gibt nur die globalen Werte `shiftMinutes` 450 und `workStartHour` 8 in `src/lib/domain.ts:309-311`.
  - `src/lib/planung/floorTeam.ts:201-210` (`roomBand`): Das Ziel ist eine Zimmerzahl je Typ, die Zeit wird nicht geprüft.
  - `src/lib/notify/dmAlerts.ts:63-86`: BEHIND_PLAN rechnet mit Kapazität bis zum globalen Schichtende.
- **v2-Abgleich:** neu. M12 in v2 („kein Schichtende“) betraf nur die Anzeige bei der Housekeeperin.
- **Schwere:** high. Teilzeit- und Azubi-Schichten sind Alltag. Ihre Restzimmer verschwinden still.
- **Lösungsrichtung:** Ein persönliches Schichtende je Kraft in Planung und Laufzeit berücksichtigen und offene Restzimmer zum Schichtende an Supervisor und DM melden.
- **Nicht verifiziert:** Warum die Kraft in der DM-Teamliste fehlte. Die Komponente der DM-Teamliste habe ich nicht gelesen.

### V3-A1-04 · high · DM kann Ankunftszeit, früheren Check-in und „sofort nötig“ in der Oberfläche nicht setzen

- **Beobachtung:**
  - Der VIP für 430 kam um 11:30 statt um 15:00.
  - Simon konnte als DM weder die ETA noch die Priorität ändern. Er bat Lukas per Chat um „sofort nötig“ (11:08).
  - Danach zeigte die Zimmerkarte weiter 15:00.
- **Simon:**
  - 11:01: „Frühere Anreise für VIP 430 lässt sich als DM nicht eintragen.“
  - 11:05, Reibung 3: „DM kann VIP-Priorität … nicht selbst setzen – nur FO oder Supervisor.“
  - 11:21, Reibung 2: „… die Zimmerkarte zeigt weiter Anreise 15:00.“
  - 11:22, Reibung 3: „Ankunftszeit für VIP lässt sich nur über das FO ändern …“
  - 17:30, Top-Reibung 2.
- **Code-Beleg:**
  - `src/app/api/arrivals/[id]/route.ts:29`: Die API verlangt `requireRole(["front_office","supervisor"])`. Laut `src/lib/rbac.ts:34` darf der DM durch. Die API würde den DM also annehmen.
  - Der Editor existiert aber nur im Front Office (`src/components/roles/FrontOfficeHub.tsx:110-112`, `:140-145`, `:209`). Die DM-Navigation (`src/lib/nav.ts:53-61`) hat keinen Anreise-Eintrag.
  - `RoomWindowGlass.tsx:202` und `SupervisorRoomDetail.tsx:133` zeigen „sofort nötig“ nur an.
  - Ein Supervisor darf laut `arrivals/[id]/route.ts:35-37` nur `neededNow` setzen.
- **v2-Abgleich:** neu.
- **Schwere:** high. Der DM kann auf eine VIP-Frühanreise nicht reagieren, und das hängt direkt mit V3-A1-01 (430) zusammen.
- **Lösungsrichtung:** Den vorhandenen Anreise-Editor in Zimmerkarte bzw. DM-Sicht anbieten. Der Server erlaubt es schon.

### V3-A1-05 · high · Gastwünsche erreichen den DM nicht und bleiben unbearbeitet

- **Beobachtung:** Der Reinigungswunsch für 115 und das Gast-DND für 214 stehen bei Sim-Ende noch auf RECEIVED. Niemand hat sie angefasst.
- **Simon:** 09:44, Idee: „Der DM muss Gästeanfragen unbedingt bekommen und darauf reagieren können.“
- **Code-Beleg:**
  - `src/lib/guestActions.ts:126-144`: Ein Gastwunsch sendet `guestrequest:new`.
  - `src/app/duty-manager/view.tsx:100-113`: Die DM-Ansicht abonniert weder `guestrequest:new` noch `notification:new`.
  - `src/app/duty-manager/view.tsx:193`: Die Live-Listen wurden laut Kommentar entfernt.
- **v2-Abgleich:** neu. Nachbar von H14 („DM erfährt Wichtiges nicht“, behoben für Krankmeldung, Sperre, Personalmangel und VIP-Verzug, aber nicht für Gastwünsche).
- **Schwere:** high. Ein Gastwunsch bleibt ohne Reaktion, und der Gast sieht weiter „Eingegangen“.
- **Lösungsrichtung:** Offene Gastwünsche als eigene, live aktualisierte Liste beim DM führen, mit Übernehmen und Erledigen.
- **Einschränkung:** Ob der Wunsch 115 zum Zimmerzustand passte, ist zweifelhaft (S06). Der Befund gilt trotzdem, denn auch 214 blieb liegen.

### V3-A1-06 · medium · Gast-„Bitte nicht stören“ (2 Stunden) läuft nie ab

- **Beobachtung:** 214 hat DND für 2 Stunden gesetzt. Bei Sim-Ende (17:31) gilt das Zimmer weiter als Gast-DND und ist DIRTY.
- **Simon:** 10:45, Idee: „Es muss sichtbar sein, wer ein Zimmer auf DND gestellt hat …“. Zum Ablauf selbst gibt es kein Zitat.
- **Code-Beleg:**
  - `src/lib/guestActions.ts:126-144`: Das Zeitfenster wird nur im `detail`-JSON gespeichert.
  - `src/app/api/rooms/route.ts:91`: `guestDndActive` gilt für jeden DND-Wunsch mit Status RECEIVED oder IN_PROGRESS. Das Fenster (`TWO_HOURS`, `src/lib/guest.ts:17`/`21`) wird nie ausgewertet.
  - `src/lib/rooms/dndReminder.ts:21-23`: Es gibt nur eine Erinnerung zur festen Stunde, keinen Ablauf.
- **v2-Abgleich:** neu. Gleiches Muster wie H4 in v2 („Sperren enden nie“, behoben für Sperren).
- **Schwere:** medium. Das Zimmer bleibt ungereinigt blockiert, bis jemand den Wunsch von Hand schließt.
- **Lösungsrichtung:** Das gespeicherte Fenster beim Lesen auswerten und abgelaufene Gast-DND schließen oder melden.

### V3-A1-07 · medium · DND-Kachel des DM zählt Gast-DND nicht und aktualisiert sich nicht

- **Beobachtung:** Nach dem Gast-DND in 214 zeigte die DM-Startseite weiter keinen DND. Die Live-Zustellung an Supervisor und HK dauerte nachweislich 68 ms.
- **Simon:** 10:20, Reibung 2: „DM-Startseite zeigt DND-Zimmer nicht korrekt: 214 hat DND gemeldet, die Startseite wurde nicht aktualisiert.“
- **Code-Beleg:**
  - `src/lib/dayplan/glance.ts:81`: `dnd` zählt nur `status==="BLOCKED" && blockReason==="DND"`, also nur Personal-DND.
  - `dndBlockedSummary` (`:54-67`, `:85`) enthielte Gast-DND, wird aber nur in der Supervisor-Variante gezeigt (`src/components/TodayAtAGlance.tsx:188-190`). Der DM sieht `kpis.dnd` (`src/components/dutymanager/DutyHouse.tsx:55`).
  - Ohne `guestrequest:new`-Abo (`duty-manager/view.tsx:100-113`) lädt die Kachel nicht nach.
- **v2-Abgleich:** neu (gleiche Familie wie M5 „Zahlen widersprechen sich“).
- **Schwere:** medium. Der DM hat ein falsches Lagebild, aber es entsteht kein direkter Schaden.
- **Lösungsrichtung:** Die DM-Kachel auf dieselbe Zählung wie den Supervisor umstellen und bei Gastwünschen nachladen.

### V3-A1-08 · medium · Pausen sind für den DM nicht sichtbar, überzogene Pausen ohne Warnung

- **Beobachtung:** Lucia blieb laut Protokoll etwa 45 Minuten in Pause, ohne dass jemand gewarnt wurde. Simon sah aus DM-Sicht überhaupt keine Pausen.
- **Simon:**
  - 14:21, Fehler: „Keiner der Housekeeper hat sich zur Pause gemeldet (aus DM-Sicht keine Pausenmeldung sichtbar).“
  - 17:30, Top-Reibung 1 und 3 („wer arbeitet …“, „Pausen … gehen unter“).
- **Code-Beleg:**
  - `src/lib/work/pauseData.ts:12-14`: Eine Pause hängt an der Aufgabe (Tabelle WorkPause) und wird per `work:pause` gesendet.
  - In `src/lib/escalations.ts` gibt es keine Pausen-Eskalation. Die Typen sind nur OOO_EXPIRED `:55`, BLOCKED_RECHECK `:72`, WELFARE_CHECK `:85`, ETA_AT_RISK `:107`, DND_REMINDER `:149` und RELEASE_QUEUE_BACKLOG `:167`.
  - In `src/lib/notify/dmAlerts.ts` gibt es ebenfalls keinen Pausenalarm. Eine Suche nach Pausen-Überzug im gesamten `src` blieb ohne Treffer.
- **v2-Abgleich:** bekannt (v2 Niedrig Nr. 10, „Pause ohne Dauer und ohne Ende-Anzeige“, F6). Die Anzeige wurde verbessert, Warnung und DM-Sicht fehlen weiter.
- **Schwere:** medium.
- **Lösungsrichtung:** Pausenstatus je Person in der DM- und Team-Ansicht zeigen und ab Sollpausendauer an den Supervisor melden.
- **Nicht verifiziert:** Ob Simons „keine Pausenmeldung“ teils daran liegt, dass Runner-HK sich nicht abmelden. Laut Protokoll gab es Pausen, also sehe ich das als Sichtbarkeits-, nicht als Runner-Problem.

### V3-A1-09 · medium · Freigabe-Rückstau-Meldung nur hausweit und nur an Supervisoren

- **Beobachtung:** Ab Mittag stauten sich fertige Zimmer auf den Etagen 1, 3 und 5. Die Rückstau-Meldung zeigt nur eine Hauszahl und ging nicht an den DM. Welche Etage hängt, war nicht erkennbar.
- **Simon:** 17:30, Top-Reibung 3: „… Anreise-Freigaben gehen unter“.
- **Code-Beleg:** `src/lib/escalations.ts:161-175`:
  - `prisma.room.count({status:"CLEAN"})` zählt hausweit (`:163`).
  - Die Meldung geht nur an `targetRole "supervisor"` (`:169`), im 30-Minuten-Raster (`:165`).
  - Es gibt keine Aufteilung nach Etage oder zuständigem Supervisor.
- **v2-Abgleich:** bekannt (v2 Niedrig Nr. 5, „Freigabe-Rückstau-Alarm … mit veralteter Zahl“).
- **Schwere:** medium. Die Meldung zeigt den hängenden Bereich nicht und erreicht den DM nicht. Das verstärkt V3-A1-01.
- **Lösungsrichtung:** Rückstau je Etage bzw. Supervisor ausweisen und bei Anreise-Zimmern an den DM eskalieren.

### V3-A1-10 · medium · „Zusätzliches Personal anfordern“ ist nirgends eingebaut

- **Beobachtung:** Simon wollte eine Zusatzkraft anfordern und fand keinen Weg dafür.
- **Simon:** 08:33, Reibung 3: „Kein Weg, zusätzliche Kraft direkt anzufordern (Text 'Zusätzliches Personal anfordern' existiert, ist aber nirgends eingebaut; Umweg nur über Einstellungen → aktiv).“ Dazu 17:30, Top-Reibung 2.
- **Code-Beleg:**
  - Die Texte `staffingRequestStaff` und weitere stehen in `src/lib/i18n/translations.ts:2741-2744` (deutsch) bzw. `:579-582`.
  - Eine Suche im gesamten `src` findet außerhalb von `translations.ts` keine Verwendung.
  - Der Server-Weg existiert: `src/app/api/notifications/route.ts:57-77` (POST, nur `supervisor`, Meldung STAFFING_REQUEST an den DM). Er ist aber nicht angebunden.
  - Für den DM selbst, also Zusatzkraft ins Team holen, gibt es keinen Direktweg.
- **v2-Abgleich:** neu.
- **Schwere:** medium. Bei Personalmangel fehlt sowohl der Meldeweg Supervisor → DM als auch die Handlung des DM.
- **Lösungsrichtung:** Den vorhandenen POST in der Supervisor-Ansicht anbinden und dem DM „Kraft für heute hinzufügen“ direkt anbieten.

### V3-A1-11 · medium · DM sieht Supervisor-Tätigkeit und Planverzug nicht

- **Beobachtung:**
  - Simon konnte nicht erkennen, welcher Supervisor was abnimmt oder ob jemand fehlt. Dass die Etagen 1, 3 und 5 den ganzen Tag ohne Abnahme blieben, fiel ihm erst spät auf.
  - BEHIND_PLAN-Meldungen gab es laut Protokoll, sie gingen aber unter.
- **Simon:**
  - 08:27, Idee: „DM muss … vor allem die Supervisor-Aktivitäten überblicken können.“
  - 09:02, Idee: „Supervisor-Aktivitäten nicht sichtbar“
  - 09:28, Idee: „Live-Board, Bereich 'Team heute': die Supervisor-Karten ergänzen“
  - 13:39, Reibung 3: „Als DM … fühle ich mich nicht wirklich ins Geschehen eingebunden – fatal.“
  - 17:30, Top-Reibung 1 und 3.
- **Code-Beleg:**
  - `src/app/duty-manager/view.tsx:166`: Die Supervisor-Liste zeigt nur „Etagen ohne Supervisor“.
  - `:193`: Die Live-Listen sind entfernt.
  - `src/lib/notify/dmAlerts.ts:63-86`: BEHIND_PLAN wird höchstens einmal pro Stunde gemeldet, nur als Glockeneintrag.
- **v2-Abgleich:** neu. Regressions-Verdacht zu M1: In v2 sah „nur der Duty Manager“ Startzeit und Sollzeit in den Live-Listen, und diese Listen sind laut `view.tsx:193` entfernt. Ob die Information an anderer Stelle beim DM steht, habe ich nicht geprüft.
- **Schwere:** medium. Das ist ein Lagebild-Mangel und die Hauptursache dafür, dass V3-A1-01 unbemerkt blieb.
- **Lösungsrichtung:** Supervisor-Karten mit letzter Abnahme, offenen Freigaben und Etagen ins Live-Board bzw. die DM-Startseite aufnehmen.

### V3-A1-12 · medium · Live-Board nur über die Tagesplanung erreichbar

- **Beobachtung:** Das von Simon gelobte Live-Board ist nur über die Tagesplanung erreichbar.
- **Simon:** 09:17, Reibung 2: „Live-Board ist nur aus der Tagesplanung erreichbar. Es ist das beste Board … und soll direkt in der Seitenleiste stehen.“
- **Code-Beleg:** `src/lib/nav.ts:53-61`: Die DM-Navigation hat keinen Board-Eintrag. Eine Suche nach „board“ oder „live“ in `nav.ts` bleibt ohne Treffer.
- **v2-Abgleich:** neu.
- **Schwere:** medium. Das wichtigste Lagebild-Werkzeug ist versteckt.
- **Lösungsrichtung:** Einen Eintrag in der DM-Seitenleiste ergänzen.

### V3-A1-13 · medium · Supervisor-Zuweisung im Etagen-Schritt nicht auffindbar

- **Beobachtung:** Bei der Morgenplanung konnte Simon zunächst keinen Supervisor einer Etage zuweisen.
- **Simon:**
  - 07:21, Fehler: „Kann im Etagen-Schritt keinen Supervisor zuweisen“
  - 07:24, Reibung 3: „… erst Namen antippen, dann Etagen – Etagen vorher gesperrt, ohne Hinweis. Muss dringend verbessert werden.“
- **Code-Beleg:** `src/components/planung/FloorTeamStep.tsx:120`: `<button disabled={!activePerson} …>`. Die Etagen sind gesperrt, bis eine Person gewählt ist. Der erklärende Hinweis erscheint erst, wenn schon eine Person aktiv ist (`:105-106`). Ziehen auf die Ablagefläche funktioniert (`:117-118`).
- **v2-Abgleich:** neu.
- **Schwere:** medium. Die Funktion geht, wird aber übersehen, und davon hängt die Supervisor-Abdeckung ab (siehe V3-A1-01).
- **Lösungsrichtung:** Den Hinweis vor der Auswahl zeigen bzw. Etagen-Antippen ohne vorherige Person zulassen.

### V3-A1-14 · low · Plan-Hinweis „hat 12 Zimmer, Ziel 13–14“ zeigt eine falsche Zahl

- **Beobachtung:** Laut Hinweis hatte Aylin Kaya 12 Zimmer. Tatsächlich waren ihr schon 15 zugeteilt.
- **Simon:** 08:42, Reibung 1: „Hinweis bei Aylin Kaya: 'hat 12 Zimmer. Ziel sind 13–14.' – tatsächlich hat sie schon 15 zugeteilte Zimmer (Zählung im Hinweis stimmt nicht).“
- **Code-Beleg:** `src/lib/autoplan/result.ts:84-89`: Die Warnung ROOMS_OUT_OF_BAND nutzt `m.rooms`, also die Zimmer dieser Kraft im Entwurf (`result.ts:38`). Die Ansicht rechnet sie aus `draft.assignment` neu (`src/components/planung/usePlanungFlow.ts:179`).
- **v2-Abgleich:** neu.
- **Schwere:** low. Der Hinweis ist irreführend, aber ohne Folge.
- **Lösungsrichtung:** Warnung und Zählung aus derselben Quelle speisen.
- **Ursache unbelegt:** Warum Entwurf und angezeigte Zuteilung auseinanderliefen, ist nicht geklärt. Vermutlich wurden außerhalb des Entwurfs schon 3 Zimmer zugeteilt.

### V3-A1-15 · low · Veralteter Etage-5-Hinweis auf der DM-Startseite

- **Beobachtung:** Die DM-Startseite meldet, die Zimmerliste für Etage 5 sei nur eine rechnerische Schätzung. Die offizielle Liste ist inzwischen hinterlegt.
- **Simon:** 09:00, Reibung 2: „DM-Startbildschirm meldet 'Zimmerliste für Etage 5 ist eine rechnerische Schätzung …'. Nicht mehr aktuell …“
- **Code-Beleg:**
  - `src/lib/floorplan/hotelDeRome.ts:158`: Es steht weiter `unconfirmedFloors [5]`.
  - `hotelDeRome.ts:128-135`: Die Konstante für Etage 5 hat nur 15 Nummern (525, 531 und 532 fehlen).
  - Die Zimmerliste `src/lib/rooms/roomList.ts:139-156` und der Endstand haben 18 Zimmer.
  - Banner: `src/app/duty-manager/view.tsx:183-185`, Text `translations.ts:2195`.
  - Der sichtbare Grundriss kommt aus der Datenbank (`src/app/api/floor-plan/route.ts:18-19`). Die Konstante dient nur dem Bereichs-Abgleich (`src/lib/rooms/roomListSync.ts:23`, Fallback `:28`).
- **v2-Abgleich:** neu.
- **Schwere:** low. Der Hinweis ist falsch, und für 3 Zimmer fällt der Bereichs-Abgleich auf die Etage zurück.
- **Lösungsrichtung:** Etage 5 bestätigen und die Konstante auf die offizielle Liste bringen.

---

## Simulationslücken (Runner, für Tag 2 beheben)

### V3-A1-S01 · Nur ein Supervisor gespielt

- **Was passiert:** Der Runner meldet nur Lukas Hoffmann an (`scripts/simulation/v3/runner.ts:134`). Dessen Takt liest `GET /api/rooms` nur für seine Etagen (`scripts/simulation/v3/lib/akteure.ts:98`).
- **Folge:** Etagen 1, 3 und 5 bekamen den ganzen Tag keine Abnahme. Daraus entstanden die 11 unfreigegebenen Anreisen.
- **App-Schwäche dahinter:** V3-A1-01, V3-A1-09 und V3-A1-11.

### V3-A1-S02 · Sim-Supervisor liest den Chat nicht

- **Was passiert:** `scripts/simulation/v3/lib/akteure.ts:106-115` nimmt nur ab und liest keine Chatnachrichten.
- **Folge:** Simons Bitte um 11:08 („430 sofort nötig“) wurde vom Akteur nicht gezielt umgesetzt.

### V3-A1-S03 · Doppelte Check-outs nach dem Neustart

- **Was passiert:** Nach dem Neustart um 14:02 hat der FO-Akteur alle Abreisen ein zweites Mal ausgecheckt. Das betrifft 25 Zimmer, die doppelt in `protokoll.md` stehen.
- **Bewertung:** Für die App harmlos. Der Check-out ist idempotent (`src/app/api/rooms/[id]/checkout/route.ts:33`, `already: true`, selbst geprüft).
- **Ursache:** Der Runner merkt sich erledigte Check-outs nicht über einen Neustart hinweg. `runner.ts:364` überspringt nur Ereignisse vor der Startzeit.

### V3-A1-S04 · HK-Akteure verlieren nach dem Neustart ihre laufenden Zimmer, vermutlich lief ein zweiter Runner parallel

- **Was passiert:** Ab 14:24 erscheinen 409-Meldungen. `scripts/simulation/v3/lib/hk.ts:120-122` nimmt ein laufendes Zimmer zwar wieder auf, kennt aber den Stand vor dem Neustart nicht.
- **Hinweise auf einen parallelen alten Prozess:**
  - Fertigmeldungen erscheinen zur Schätzung des alten Laufs (z. B. 136 „fertig“ um 14:05), gefolgt von 409 zur neuen Schätzung (14:43).
  - Karte 6 erscheint um 16:30 doppelt.
  - Der Endstand zeigt `abnahmen = 1`, obwohl das Protokoll nach 14:02 rund 14 Abnahmen enthält.
- **Bewertung:** Sim-Artefakt.
- **Für Tag 2:** Eine Einzelinstanz-Sperre ist nötig, dazu Zustand auf Platte. **Unbelegt:** Ob tatsächlich zwei Prozesse liefen, ließ sich read-only nicht prüfen.
- **Regie-Nachprüfung (bestätigt):** Der alte Runner (`npm run -s sim:tag -- 1`, gestartet 10:09 echte Zeit) lief nach dem System-Abbruch um Sim 14:02 als verwaister Node-Prozess weiter; beendet wurde nur die Shell-Hülle. Beide Runner spielten von 14:02 bis 17:31 dieselben Rollen parallel. Die Regie hat ihn nach Tagesende (Uhr pausiert 17:31) per Prozessliste gefunden und beendet. **Folge:** HK-Aktionen, Abnahmen und Zähler nach 14:02 sind teils doppelt und als Messwerte unzuverlässig. Die App-Befunde 01–15 hängen nicht daran (Code-Belege), der Endzustand auf dem Server ist real.

### V3-A1-S05 · Messwerte nach dem Neustart zurückgesetzt

- **Was passiert:** `messwerte.md` weist die meisten Werte als „nicht gemessen“ aus.
- **Was erhalten ist:** Credit-Spreizung 6,25 und Jana (L1) 13 gegen Schnitt 14 stehen nur im Protokoll um 09:00.
- **Messwert 1 verzerrt:** Plan bestätigt um 07:38, also netto 38 Sim-Minuten ab 07:00. Gemessen wurde in Sim-Zeit, während die Uhr während Simons Pausen teils stand.

### V3-A1-S06 · Unstimmige Drehbuch-Ereignisse

- **Keine Check-outs am Morgen:** Zwischen 07:30 und 07:40 hat das FO nicht ausgecheckt.
- **Unpassender Gastwunsch:** Der Reinigungswunsch für 115 passte nicht zum Zimmerzustand (laut Rohbefund).

### V3-A1-S07 · Runner übernimmt keine Folgehandlungen

- **Was fehlt:** Der Runner hat keine Logik für das Umverteilen bei Krankmeldung (Maria) oder Schichtende (Tim). Auch DM-Aufgaben, die eigentlich der Supervisor erledigen würde, übernimmt er nicht.
- **Folge:** Die Endzahlen (30 DIRTY) überzeichnen die Wirkung von V3-A1-02 und V3-A1-03. Die App-Befunde bleiben trotzdem bestehen, weil der DM keinen Hinweis bekam.
- **Nebenbefund:** Der automatische DM-PATCH in `runner.ts:324` (ETA, früher Check-in, „sofort nötig“) würde laut `rbac.ts:34` angenommen. Die Annahme aus der Regie, er bekäme 403, ist falsch.

---

## Verworfen / unbelegt

- **Doppel-Check-outs als App-Fehler:** verworfen, das ist ein Sim-Artefakt (S03). Der Check-out ist idempotent (`checkout/route.ts:33`).
- **„DM bekommt beim Anreise-PATCH 403“** (Regie-Annahme zu `runner.ts:324`): verworfen. Der Server erlaubt dem DM den PATCH (`rbac.ts:34`), es fehlt nur die Oberfläche (V3-A1-04).
- **„Grundriss zeigt nur 15 Zimmer auf Etage 5“:** nur teilweise belegt. Der sichtbare Grundriss kommt aus der Datenbank (18 Zimmer). Nur Konstante und Bereichs-Abgleich sind betroffen, daher in V3-A1-15 aufgenommen.
- **Credit-Spreizung 6,25 > 1,5 und Level-1-Regel nicht angewandt:** unbelegt. Die Werte stehen nur im Protokoll um 09:00. Den Code dazu (`src/lib/autoplan/cost.ts`, Gewichte) habe ich in diesem Lauf nicht geöffnet. Ein Zusammenhang mit v2-H2 (behoben) bleibt offen.
- **Team-Auswahl, Sofia (heute frei) als Supervisor im Dienst ohne Etage** (Simon 09:44, Reibung 2): unbelegt. `duty-manager/view.tsx:166` zeigt nur Etagen ohne Supervisor. Den Code der Team-Auswahl (`/api/planung/team`) habe ich nicht gelesen. Verwandt mit v2 Niedrig Nr. 4 (Team-Vorauswahl übernimmt Vortag).
- **Liegen gebliebene Abreisen nicht für den Folgetag gekennzeichnet** (Simon 07:54, Reibung 2): unbelegt, Code nicht geprüft. Die Regel stammt von Simon, das Hotel hat sie noch nicht bestätigt.
- **„Jana arbeitet scheinbar seit einiger Zeit nicht“** (Simon 16:30): vermutlich Folge von S04 (Runner-Neustart). Nicht als App-Befund geführt.
- **Kritik am Design, Ideen ohne Fehlverhalten:** keine Befunde, sondern Design-Durchgang. Betrifft 07:18, 07:30, 07:33, 09:00 (Startseite umbauen), 11:49, 11:58 und 12:47.
- **07:05, „22 Anreisen“:** von Simon um 07:07 selbst zurückgezogen.

## Positiv

- **Live-Zustellung:**

  | Ereignis | Dauer |
  |---|---|
  | Gast-DND 214 | 68 ms |
  | Mangel Dusche | 87 ms |
  | Late Check-out 317 | 58 ms |
  | Reinigungswunsch 115 | 503 ms |

- **Stabilität:** Keine 5xx-Antworten im gesamten Protokoll.
- **Live-Board:** Von Simon ausdrücklich gelobt (09:17: „das beste Board … Übersicht und Funktionen sehr gut“).
- **Technik-Auftrag:** Der Ablauf Bestätigen → Erledigt lief sauber.
- **Check-in-Sperre:** Ein Check-in bei nicht freigegebenem Zimmer wurde korrekt verhindert (die v2-Korrektur K4 trägt).
- **Import:** Alle 5 Listen wurden beim Import erkannt.
- **Planbestätigung:** um 07:38, netto 38 Sim-Minuten ab 07:00.
