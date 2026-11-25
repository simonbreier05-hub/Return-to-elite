# Messwerte Tag 1 (Mo 07.12.2026) – vervollständigt durch Regie

Lauf in zwei Teilen: Teil 1 Sim 07:00–14:02 (Runner wegen Speichermangel vom System beendet, Uhr war pausiert), Teil 2 Sim 14:02–17:31 (`--von 14:02`, Ende normal). Der Runner schreibt `messwerte.md` je Lauf neu – Teil-1-Werte unten aus `runner-teil1.log`, `protokoll.md` und Regie-Notizen ergänzt.

Nr | Messwert | Wert
---|---|---
1 | Planungsdauer Upload→Bestätigung (heute ca. 1:30 h Papier) | **netto 38 Min** (Sim 07:00 → Plan bestätigt 07:38, Uhr 1:1) · brutto ca. 1:40 h echte Zeit inkl. ca. 1 h Pause/Unterbrechung während der Planung (Stoppuhr lief mit)
2 | Listen raus um (Ziel 08:30) | **07:38** ✓ (52 Min vor Ziel)
3 | Live-Zustellung beim DM (WebSocket) | DND 214 68 ms · Mangel Dusche 87 ms · Late Check-out 317 58 ms · Reinigungswunsch 115 503 ms – technisch zugestellt; **sichtbar** war für Simon davon u. a. DND 214 nicht (DM-Kachel)
3b | Reaktion/verpasste Meldungen (Simon) | Überblick-Note 5; Pausen, Supervisor-Aktivität, Anreise-Freigaben und BEHIND_PLAN-Warnungen nicht wahrgenommen (siehe simon-feedback.md)
4 | Credit-Spanne Vollzeit (Ziel ±1,5) | **6,25** ✗ (Anna 17,25 · Lucia 14 · Sena 13,75 · Jana 13 · Petra 11 · Tim 9,5 Trainee 4 h)
5 | VIP rechtzeitig | **430**: um 11:30 IN_PROGRESS ✗, eingecheckt 12:46 (76 Min nach neuer ETA 11:30; ETA in der App blieb 15:00, DM konnte sie nicht ändern). **329** (ETA 17:00): CLEAN, nicht freigegeben ✗
5b | Anreisen freigegeben vor ETA | 9/22 eingecheckt (alle Etage 2/4). 12 CLEAN nie abgenommen (Etagen 1/3/5, Supervisor im Runner nicht gespielt), davon 8 mit überschrittener ETA; 229 DIRTY (ETA 18:15)
6 | offene Zimmer 17:30 | 32 (109, 117, 127, 130, 204, 210, 214, 221, 224, 229, 232, 233, 236, 302, 304, 308, 311, 312, 314, 315, 317, 318, 322, 334, 428, 429, 514, 515, 519, 530, 533, 534)
6b | Zimmerstatus Sim 17:31 (Server) | INSPECTED 75 · CLEAN 38 (warten auf Freigabe) · DIRTY 30 · IN_PROGRESS 2 – Details zustand-ende.json → server
7 | Pausen / vergessenes Pausenende | 6 Pausen 12:00–13:45 korrekt gemeldet (POST /api/work/pause 200). Lucia vergaß Pausenende 13:00, selbst beendet 13:45 → **45 Min unbemerkt**, keine Warnung an DM/Supervisor
8 | alle 5 Listen erkannt | 5/5 (FORECAST, DEPARTURES, ARRIVALS, TRACES, INHOUSE)
9 | Befunde je Schwere (geprüft) | critical 1 · high 4 · medium 8 · low 2 · dazu 7 Simulationslücken (befunde.md)
10 | Stabilität | **Achtung: nach 14:02 liefen zwei Runner parallel (alter Prozess verwaist, von Regie nach Tagesende beendet) – Werte nach 14:02 teils doppelt.** Keine 5xx; 4xx nur 409-Doppelmeldungen nach Runner-Neustart (Artefakt) und erwartete Rechtegrenzen

Noten Simon (1 = sehr gut, 5 = schlecht): Planung 3 · Überblick 5 · Meldungen 4 · Tempo 2 · Vertrauen in Vorschlag 3.
Top-3-Reibungen: Übersicht · Entscheidungsmacht/-freiheit des DM · Überblick.
