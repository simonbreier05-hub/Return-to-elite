/**
 * API-Antwortverträge (T2a): Typen, die Oberfläche und Server teilen.
 * Nur Typen, kein Laufzeitcode; kein Prisma, keine Gastdaten-Beispiele.
 * Die Servermodule in src/lib/* reichen sie unter ihrem bisherigen Namen weiter.
 */
import type { RoomStatus } from "./domain";

// ── Zimmer ──────────────────────────────────────────────────────

/**
 * F10 (V3-A1-02/03): „verwaiste“ Zimmer — heute zugeteilt, noch nicht fertig, aber die Kraft arbeitet nicht mehr
 * (krank/abwesend gemeldet oder ihr persönliches Schichtende ist erreicht). Nichts wird gespeichert, alles abgeleitet:
 * sobald der Supervisor umverteilt (oder die Kraft wieder da ist), verschwindet das Kennzeichen von selbst.
 * Keine automatische Umverteilung (Planung L1: Supervisor entscheidet).
 */
export type OrphanReason = "SICK" | "SHIFT_END";

export interface PauseView { reason: string | null; since: string; byName: string | null; byRole: string | null }

export interface RoomDetail {
  id: string; number: string; floor: number; section: string; type: string;
  status: RoomStatus; blockReason: string | null; oooUntil: string | null; /** F2: Sperrgrund (alle Rollen, die das Zimmer sehen) */ oooReason: string | null; reworkNote: string | null; occupancy: string | null;
  isCheckoutToday: boolean;
  assignedTo: { id: string; name: string; dailyNumber: number | null } | null;
  /** Tagesplan-Infos (nur wenn es einen Plan für heute gibt). */
  day: { kind: string | null; laundry: boolean; vip: boolean; eta: string | null; guest: string | null; pax: number | null; credits: number } | null;
  guestDndActive: boolean;
  /** F10: verwaist (Kraft krank/abgemeldet oder nach ihrem Schichtende, Zimmer offen) — nur Supervisor/DM. */
  orphaned: OrphanReason | null;
  traces: { id: string; code: string; text: string; dept: string; status: string; doneAt: string | null }[];
  notes: { id: string; body: string; status: "OPEN" | "DONE"; kind: string; author: { name: string; role: string }; createdAt: string; roomId: string }[];
  /** Aktive Pause des Zimmers (Grund-Code, seit, von wem). */
  pause: PauseView | null;
  /** Darf die anfragende Person Nachrichten an dieses Zimmer sehen/schreiben (src/lib/work/access.ts)? */
  canMessage: boolean;
  defects: { id: string; category: string; note: string; workOrder: { status: string } | null; reportedBy: { name: string; role: string } | null }[];
  guestRequests: { id: string; kind: string; detail: string | null; status: string; createdAt: string }[];
  /** Zimmer-Logbuch: letzte Änderungen an diesem Zimmer (nie Texte, nur Art + Zeit + Person). */
  logbook: { id: string; action: string; at: string; by: string | null; from: string | null; to: string | null }[];
  allowedStatuses: RoomStatus[];
  /** Bitte-nicht-stören (Sperre mit Grund DND) ist von diesem Status aus erlaubt. */
  canBlock: boolean;
  /** F4 (H3): `skill` = Stufe und Einschränkungen — nur für Supervisor/Duty Manager gefüllt, nie für andere Rollen. */
  attendants: { id: string; name: string; dailyNumber: number | null; skill?: { level: number; restrictions: string[] } }[];
  /** F11 (V3-A1-04): erwartete Anreise ins Zimmer (nur Id, keine Gastdaten) und ob die Rolle sie bearbeiten darf (Front Office/DM). */
  arrivalId: string | null;
  canEditArrival: boolean;
}

/**
 * F2: gesperrte Zimmer („Außer Betrieb“, Altbestand „Nicht im Service“) für die Kachel „Gesperrte Zimmer“ auf den Startseiten von
 * Duty Manager, Supervisor und Front Office. Nur Zimmer, Grund, Dauer, Belegung/Anreise — keine Gastdaten.
 * `readyForRelease`: alle Technik-Aufträge des Zimmers erledigt (mindestens einer) → „Bereit zur Freigabe“.
 */
export interface BlockedRoom {
  id: string; number: string; floor: number; status: string; reason: string | null; until: string | null; since: string | null;
  expired: boolean; occupied: boolean; arrivalToday: boolean; readyForRelease: boolean;
}

/**
 * F3 Teil 4 (Befund H9, Regel B5 neu, Entscheidung Frage 5): Zimmerwechsel in einem Schritt durch Front Office, Supervisor
 * oder Duty Manager — ohne zweite Freigabe. Keine Hausmann-Aufgabe, kein Gepäck (nicht Teil von StayClean).
 *
 *  - Ziel: frei, geprüft (INSPECTED), nicht gesperrt, keine Anreise heute, kein Aufenthalt „im Haus“ (`eligibleTargets`).
 *  - Der Aufenthalt wandert ins Zielzimmer: Der Gastcode des Zielzimmers zeigt ihn, der alte Code nichts mehr (S1, guestStay.ts).
 *  - Altes Zimmer: schmutzig, Art Abreise (Handeingabe), Kennzeichen „Zimmerwechsel → Ziel“ bis zur Freigabe.
 *    Zielzimmer: belegt, Bleiber, „von alt“ für den Tag.
 *  - Offene Gastwünsche wandern mit; Notizen zum alten Zimmer bleiben dort.
 *  - Meldungen: Housekeeperinnen beider Zimmer, Supervisoren der Etagen, Duty Manager, Front Office — nur Zimmernummern.
 */
export interface RoomChangeTarget { id: string; number: string; floor: number; type: string }

// ── Listen ──────────────────────────────────────────────────────

/** F1: CARRYOVER = Rest vom Vortag (Tagesplan), EXTRA = ohne Tagesplan-Eintrag, heute zugeteilt (K3) — beide wie Abreise gereinigt. */
export type RoomDayKind = "DEPARTURE" | "SAME_DAY_TURN" | "STAYOVER" | "ARRIVAL" | "CARRYOVER" | "EXTRA";

export interface TraceView { id: string; code: string; text: string; dept: string; status: string }

export interface RoomRow {
  id: string;
  number: string;
  floor: number;
  status: string;
  routeOrder: number | null;
  assignedToId: string | null;
  assignedOn: string | null;
  occupancy: string;
  blockReason: string | null;
  kind: RoomDayKind | null;
  laundry: boolean;
  vip: boolean;
  eta: string | null;
  /** Anrede + Titel + Nachname bzw. nur Nachname — nie Vornamen, nie Alter. */
  guest: string | null;
  /** Sprache des Aufenthalts (`Stay.language`, z. B. „de“, „en“) — nur das Kürzel, für den Sprach-Chip (D2). */
  lang: string | null;
  pax: number | null;
  dnd: boolean;
  credits: number;
  traces: TraceView[];
  /** Zimmertyp (STANDARD, JUNIOR_SUITE …). */
  type: string;
  /** Offene Mängel — nur mit `extra` (Supervisor/Duty Manager), sonst 0. */
  defects: number;
  /** Offener Gästewunsch (CLEAN_REQUEST | CONTACT) — nur mit `extra`, sonst null. */
  wish: string | null;
  /** F10: verwaist (Kraft krank/abgemeldet oder nach Schichtende, Zimmer offen) — nur mit `extra`, sonst null. */
  orphaned: OrphanReason | null;
  /** Aktive Pause des Zimmers (Grund-Code, seit, von wem) — Supervisor/Duty Manager sehen sie in den Listen. */
  pause: PauseView | null;
  /** H2: offene Hinweise des Teams zum Zimmer (RoomNote OPEN, nicht vom Gast), z. B. aus der Planungsphase — auch für Housekeeper. */
  hints: { id: string; body: string }[];
  /** Planung L1 (Regel 10): Rush/Sofort — `Arrival.neededNow` (nur Front Office/Supervisor setzen es). */
  rush: boolean;
  /** Planung L1 (Regel 7): offener Gastwunsch „Reinigung jetzt“. Nur das Signal, kein Text. */
  serviceNow: boolean;
  /** Planung L1 (Regel 9): Gastwunsch „Reinigung ab HH:MM“ — Zimmer rückt nach hinten, Uhrzeit sichtbar. */
  cleanAfter: string | null;
  /** Planung L1 (Regel 7): abreisender Gast ist ausgecheckt (nur bei Turns von Bedeutung). */
  checkedOut: boolean;
  /** Betrieb L2 (Punkt 2): Start der Reinigung (ISO, `Room.statusSince` bei IN_PROGRESS), sonst null. */
  startedAt: string | null;
  /** Betrieb L2 (Punkt 2): geschätzte Dauer = Credit × minutesPerCredit. */
  estMinutes: number;
  /** F6 (M13): Gast heute außer Haus „HH:MM–HH:MM“ (Ausflug), sonst null. */
  outside: string | null;
  /** F6 (M1): Marker Suite / Allergiker-Zimmer. */
  suite: boolean;
  allergy: boolean;
  /** Betrieb L2 (Punkt 3): Late Check-out „HH:MM“ (Report oder Front Office), sonst null. */
  lateCheckout: string | null;
  /** Betrieb L2 (Punkt 4): DND ab dndReminderHour noch nicht gereinigt — „Karte ans Zimmer hängen“. */
  dndCard: boolean;
  /** Betrieb L2 (Punkt 11): Gast hat heute die Green Option gewählt — Wäschewechsel entfällt (`laundry` ist dann false). */
  green: boolean;
  /** F3 Teil 4 (H9): altes Zimmer eines Zimmerwechsels → Zielnummer (bis freigegeben), Zielzimmer ← Herkunft (für den Tag). */
  roomChangeTo: string | null;
  roomChangeFrom: string | null;
}

export interface HousemanItem {
  id: string;
  roomId: string;
  roomNumber: string;
  floor: number;
  text: string;
  /** Uhrzeiten aus dem Trace-Text, falls vorhanden. */
  times: string[];
  status: "OPEN" | "DONE";
  doneAt: string | null;
  roomTaskId: string | null;
  /** Dem Hausmann zugeteilt (null = für alle). */
  assignedToId: string | null;
  assignedToName: string | null;
  /** Wer die Aufgabe abgehakt hat (aus dem Logbuch) — nur bei erledigten. */
  doneByName: string | null;
  /** Anrede + Titel + Nachname — nie Vornamen. */
  guest: string | null;
  /** Rückbau (Twin zurück) ist erst nach der Abreise dran. */
  waitsForDeparture: boolean;
  /** Betrieb L2 (Punkt 9): Anreisezeit des Gastes „HH:MM“ (Tagesplan) — Sortierung nach Anreise, sonst Zimmernummer. */
  eta: string | null;
  /** Aktive Pause (Grund-Code, seit, von wem) — pausiert zählt nicht als erledigt. */
  pause: PauseView | null;
  /** F7 (H16): offen seit einem früheren Tag „YYYY-MM-DD“ (aufgeschoben / nicht erledigt) — steht oben mit Kennzeichen. */
  since: string | null;
}

export interface LiveSupervisor { id: string; name: string; floors: number[]; rooms: number; done: number; open: number; list: RoomRow[] }

export interface LiveHouseman { id: string; name: string; assigned: number; done: number }

export interface LiveOverview {
  date: string | null;
  supervisors: LiveSupervisor[];
  /** Etagen ohne Supervisor (Zimmer, die niemand prüft). */
  uncoveredFloors: number[];
  housemen: LiveHouseman[];
  /** Aufgaben für alle Hausmänner (nicht zugeteilt). */
  unassignedTasks: { total: number; done: number };
  tasks: HousemanItem[];
}

/**
 * Reine Service-Bausteine ohne Datenbank — dürfen in Client-Komponenten (z. B. ServiceOverview.tsx) importiert werden.
 * Nie `@/lib/db` hier importieren: sonst landet Prisma im Browser-Bündel (S0: db.ts liest Prisma.dmmf beim Laden → /planung stürzt ab).
 */
export type ServiceKey = "TURN" | "DEPARTURE" | "STAYOVER_LINEN" | "STAYOVER" | "ARRIVAL";

export interface ServiceExtra { dept: string; label: string; done: boolean }

export interface ServiceRoom {
  id: string; number: string; floor: number; type: string;
  service: ServiceKey; vip: boolean; eta: string | null; allergy: boolean; dnd: boolean;
  credits: number; status: string; done: boolean; assignedToName: string | null; extras: ServiceExtra[];
  /** Aktive Pause (Grund, seit, von wem). */
  pause: RoomRow["pause"];
}

export interface ServiceOverview {
  date: string | null;
  floors: number[];
  rooms: ServiceRoom[];
  counts: Record<ServiceKey, number> & { clean: number; special: number };
}

// ── Planung ─────────────────────────────────────────────────────

export type TeamRole = "SUP" | "HK" | "HM";

/** Zuteilung: Person → Etagen (aufsteigend). */
export type FloorAssign = Record<string, number[]>;

export interface FloorLoad {
  floor: number;
  /** Zu reinigende Zimmer laut Vorschlags-Eingabe (Abreise, Turn, Bleiber, Liegengebliebenes). */
  rooms: number;
  credits: number;
  departures: number;
  stayovers: number;
  /** Zimmer mit VIP/Suite/Allergiker/vielen Traces. */
  demanding: number;
}

export interface FloorReason { floor: number; days: number; of: number; lastSeen: string; /** H3: aus Planungsänderungen gelernt statt aus Einsätzen. */ learned?: boolean }

export interface FloorSuggestion { userId: string; floor: number; reason: FloorReason }

export interface HouseSupervisor { letter: string; tone: 1 | 2 | 3; name: string }

export interface TeamSelection { hk: string[]; sup: string[]; hm: string[] }

export interface FloorPerson {
  id: string; name: string; role: TeamRole;
  /** Nur Housekeeper (Beschäftigtendaten, nur Supervisor sehen das). */
  level?: number; kind?: string; roomsLo?: number; roomsHi?: number;
  /** H3: Minuten je Art aus Messdaten (nur wenn „Messdaten in Planung verwenden" an ist). */
  minutes?: { DEPARTURE: number; STAYOVER: number };
  badge?: HouseSupervisor;
}

export interface FloorTeamState {
  date: string;
  people: FloorPerson[];
  loads: FloorLoad[];
  /** Stand heute (Supervisor: dauerhaft; Housekeeper/Hausmann: nur wenn floorsOn = heute). */
  assign: FloorAssign;
  suggestions: FloorSuggestion[];
  rules: { window: number; minDays: number; demandingShare: number; maxFloors: number; shiftMinutes: number };
}

export interface TeamMember { id: string; name: string }

export interface HkMember extends TeamMember {
  kind: string; level: number; target: number; roomsLo: number; roomsHi: number;
  /** F10: Schichtende an diesem Tag („heute bis“, sonst Standard) — `today` = nur für diesen Tag gesetzt. */
  shiftEnd: string | null; shiftEndIsToday: boolean;
}

export interface SupMember extends TeamMember { badge: HouseSupervisor }

export interface TeamState {
  date: string;
  hasPlan: boolean;
  demand: { credits: number; rooms: number };
  members: { hk: HkMember[]; sup: SupMember[]; hm: TeamMember[] };
  selected: TeamSelection;
  source: "today" | "previous" | "default";
  /** Etage → Supervisor-ID (nur Gewählte; sonst leer). */
  floorAssign: Record<number, string | null>;
  /** F11: übrige Zimmermädchen (nicht aktiv) für „Kraft für heute hinzufügen“ — Name + Kennzeichen, kein Typ/Stufe. */
  candidates: { id: string; name: string; inactive: boolean; absent: boolean }[];
}

/** F11: eine Person im „Team heute“ des Duty Managers — Rolle, Etagen, Schichtende; `kind` nur für Housekeeper (Beschäftigtendaten). */
export interface DayTeamPerson { id: string; name: string; role: "HK" | "SUP" | "HM"; kind?: string; shiftEnd?: string | null; floors: number[]; rooms?: number }

export interface DayTeamView {
  date: string;
  people: DayTeamPerson[];
  /** Alle übrigen Zimmermädchen (auch nicht aktive und heute abgemeldete) für „Kraft für heute hinzufügen“. */
  candidates: { id: string; name: string; inactive: boolean; absent: boolean }[];
}

/** F12b (Simon 4): Tagesdetails einer Person für den Duty Manager — Zimmer/Aufgaben heute, Fortschritt, laufende Pause. Keine Gastdaten, kein Aufgabentext. */
export interface PersonDay {
  id: string;
  name: string;
  role: string;
  floors: number[];
  absent: boolean;
  rooms: { id: string; number: string; floor: number; status: string; paused: boolean }[];
  tasks: { id: string; roomNumber: string; floor: number; code: string; done: boolean }[];
  done: number;
  total: number;
  pause: { targetType: string; targetId: string; roomNumber: string | null; since: string; reason: string | null } | null;
}

// ── Import ──────────────────────────────────────────────────────

/**
 * Plausibilitätsprüfung nach dem Import (rein, ohne DB, client-sicher): Zahlen der fünf Listen untereinander, mit dem
 * Tagesplan und mit der Forecast-Zeile des Tages vergleichen. Jede Abweichung ist ein Befund mit konkretem Unterschied
 * („In-House zeigt 90 belegt, Forecast erwartet 113“). Nie blockierend — der Supervisor bestätigt und plant weiter.
 * Nur Zahlen und Zimmernummern, keine Gastdaten.
 */
export type PlausibilityKey = "OCCUPIED" | "ARRIVALS" | "DEPARTURES" | "PERSONS" | "OCCUPANCY" | "UNKNOWN_ROOMS";

export interface PlausibilityFinding {
  key: PlausibilityKey;
  /** Verständlicher Satz mit beiden Zahlen. */
  message: string;
}

export interface PlausibilityState { date: string; findings: PlausibilityFinding[]; signature: string; acknowledged: boolean }

/** F4-Nachtrag (M8): ein Eintrag im Importverlauf des Tages — nur Liste, Zeitpunkt, Person, Zeilen. Nie Gastdaten. */
export interface ImportHistoryEntry {
  at: string;
  type: string;
  action: "APPLIED" | "DELETED";
  by: string | null;
  rows: number | null;
  businessDate: string | null;
}

// ── Chat ────────────────────────────────────────────────────────

/**
 * Betrieb L2 (Punkt 10, Meeting 13.11.2026): Lesebestätigung — der Absender sieht je eigener Nachricht, wie viele der
 * Leserinnen/Leser des Kanals (Abteilung) bzw. die Person (Direktnachricht) sie gelesen haben. Kein neues Speicherfeld:
 * abgeleitet aus `ChatReadState.lastReadAt` (wer den Kanal nach der Nachricht geöffnet hat). Rein, ohne DB.
 */
export interface ReadReceipt {
  read: number;
  total: number;
  /** F5-Nachtrag (M16, B10): Namen für die aufklappbare Liste — nur für den Absender selbst ausgeliefert. */
  readNames?: string[];
  unreadNames?: string[];
}

export interface ChannelSummary {
  id: string; kind: "CHANNEL" | "DIRECT"; key: string;
  partner: { id: string; name: string; role: string } | null;
  unread: number; lastAt: string | null;
}

export interface ChatMessageView {
  id: string; channelId: string; body: string; originalLanguage: string; urgent: boolean; createdAt: string;
  author: { id: string; name: string; role: string };
  retracted: boolean; hidden: boolean;
  /** Betrieb L2 (Punkt 10): nur bei eigenen Nachrichten — gelesen von `read` der `total` Leser. */
  readBy?: ReadReceipt;
}

// ── Gast ────────────────────────────────────────────────────────

export type ProfileItemCode = "CLEAN_AFTER" | "NO_DAILY_LINEN" | "BABY_COT" | "EXTRA_BED" | "TWIN";

export interface ProfileItem { code: ProfileItemCode; vars?: Record<string, string>; status: "OPEN" | "TAKEN" | "DISCARDED" }

export interface GuestLegalLinkUrls {
  privacy: string | null;
  imprint: string | null;
}
