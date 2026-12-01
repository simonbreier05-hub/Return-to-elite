import { z } from "zod";

/**
 * Central domain vocabulary. Because the DB stores plain strings (to stay
 * portable between SQLite and Postgres), every value is validated against
 * these Zod enums at the API boundary.
 */

export const ROLES = [
  "room_attendant",
  "supervisor",
  "front_office",
  "concierge",
  "engineering",
  "houseman",
  "duty_manager",
] as const;
export type Role = (typeof ROLES)[number];
export const RoleSchema = z.enum(ROLES);

/** Each role's dashboard — the target of back buttons on shared sub-pages. */
const ROLE_HOMES: Record<Role, string> = {
  room_attendant: "/attendant",
  supervisor: "/supervisor",
  front_office: "/front-office",
  concierge: "/concierge",
  engineering: "/engineering",
  houseman: "/houseman",
  duty_manager: "/duty-manager",
};
export function roleHome(role: Role): string {
  return ROLE_HOMES[role];
}

export const ROOM_STATUSES = [
  "DIRTY",
  "IN_PROGRESS",
  "CLEAN", // cleaned by attendant, waiting for supervisor inspection ("to-inspect")
  "INSPECTED", // released / sellable — ONLY supervisor & duty_manager may set this
  "PICKUP", // supervisor rejected CLEAN back to the attendant (rework)
  "BLOCKED", // DND / guest in room / double locked / refused
  "DEFECT_REPORTED", // defect blocks cleaning completion, work order open
  "OUT_OF_ORDER", // OOO with end time — room removed from inventory
  "OUT_OF_SERVICE", // OOS — sellable but not serviced
  "GREEN_OPT_OUT", // guest opted out of cleaning today (green program)
] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];
export const RoomStatusSchema = z.enum(ROOM_STATUSES);

export const BLOCK_REASONS = ["DND", "GUEST_IN_ROOM", "DOUBLE_LOCKED", "REFUSED"] as const;
export type BlockReason = (typeof BLOCK_REASONS)[number];
export const BlockReasonSchema = z.enum(BLOCK_REASONS);

/** Short forms that fit inside a board tile without wrapping. */
export const BLOCK_REASON_SHORT: Record<BlockReason, string> = {
  DND: "DND",
  GUEST_IN_ROOM: "Guest in",
  DOUBLE_LOCKED: "Locked",
  REFUSED: "Refused",
};

/**
 * Categories of a five-star city hotel, smallest to largest, plus
 * UNVERIFIED — every room seeds with this until its real category is
 * entered from the property's color-coded floor plan (see
 * src/lib/floorplan/hotelDeRome.ts for why: the source paper plans mark
 * type only via grayscale shading a phone photo can't reliably read).
 */
export const ROOM_TYPES = [
  "UNVERIFIED",
  "CLASSIC",
  "SUPERIOR",
  "DELUXE",
  "JUNIOR_SUITE",
  "SUITE",
  "PENTHOUSE",
] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  UNVERIFIED: "Needs type (unverified)",
  CLASSIC: "Classic",
  SUPERIOR: "Superior",
  DELUXE: "Deluxe",
  JUNIOR_SUITE: "Junior Suite",
  SUITE: "Suite",
  PENTHOUSE: "Penthouse",
};

/**
 * Cleaning "credits" per room type — the house's own unit for balancing a
 * plan (heavier rooms count for more than one "room"). These are just the
 * code fallback: src/lib/settings.ts#getRoomTypeCredits overrides any of
 * them from the Setting table, so the actual value is never hardcoded in a
 * UI — a new room type or a house policy change needs no redeploy, only a
 * Setting row.
 */
export const ROOM_TYPE_DEFAULT_CREDITS: Record<RoomType, number> = {
  UNVERIFIED: 1,
  CLASSIC: 1,
  SUPERIOR: 1,
  DELUXE: 1.25,
  JUNIOR_SUITE: 1.5,
  SUITE: 2,
  PENTHOUSE: 2,
};

/** A stayover clean that isn't due for a linen change costs less than a full clean. */
export const DEFAULT_TIDY_CREDIT = 0.5;
/** How many days a stayover goes between towel/linen changes. */
export const DEFAULT_LINEN_CYCLE_DAYS = 3;
/** Guideline credit load per attendant for the day — a warning line, not a cap. */
export const DEFAULT_TARGET_CREDITS_PER_ATTENDANT = 14;

/**
 * The real property (Hotel de Rome Berlin) — digitized from the
 * housekeeping floor-plan binder. Re-exported here so existing imports of
 * `HOTEL` / `roomNumbersForFloor` from "@/lib/domain" keep working; the
 * floor-by-floor data itself, the elevator wayfinding card, and the
 * non-lettable floor facilities (HSK offices, lifts, fire escapes) live in
 * src/lib/floorplan/hotelDeRome.ts — see that file for confidence notes.
 *
 * (Supersedes an earlier, parallel `HOTEL` built from room-seed-data.json's
 * calculated pattern for floors 1, 2 and 5 — dropped during branch
 * consolidation now that all five floors have a real, photographed plan.)
 */
export {
  HOTEL,
  FLOORS,
  FLOOR_PLAN,
  ELEVATOR_WAYFINDING,
  FLOOR_FACILITIES,
  roomNumbersForFloor,
  planEntryFor,
  primaryHskFor,
  type RoomPlanEntry,
  type WayfindingLeg,
  type FloorFacilityEntry,
} from "./floorplan/hotelDeRome";

export const DEFECT_CATEGORIES = [
  "PLUMBING",
  "ELECTRICAL",
  "HVAC",
  "FURNITURE",
  "IT_TV",
  "MINIBAR",
  "OTHER",
] as const;
export type DefectCategory = (typeof DEFECT_CATEGORIES)[number];
export const DefectCategorySchema = z.enum(DEFECT_CATEGORIES);

export const WORK_ORDER_STATUSES = ["OPEN", "ACK", "IN_PROGRESS", "RESOLVED"] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];
export const WorkOrderStatusSchema = z.enum(WORK_ORDER_STATUSES);

/** A room note's own lifecycle — separate from RoomStatus/WorkOrderStatus. */
export const NOTE_STATUSES = ["OPEN", "DONE"] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];
export const NoteStatusSchema = z.enum(NOTE_STATUSES);

/** NOTE = Notiz wie bisher; MESSAGE = Nachricht an Zimmer/Aufgabe (nur Beteiligte, mit Meldung) — src/lib/work/messages.ts. */
export const NOTE_KINDS = ["NOTE", "MESSAGE"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

/** Was pausiert werden kann (ein Mechanismus für alle Abteilungen, Tabelle WorkPause). */
export const PAUSE_TARGETS = ["ROOM", "ROOMTASK", "TRACE", "WORKORDER"] as const;
export type PauseTarget = (typeof PAUSE_TARGETS)[number];
export const PauseTargetSchema = z.enum(PAUSE_TARGETS);

/** Feste Pausengründe (kein Freitext — Details schreibt man als Nachricht an die Aufgabe). */
export const PAUSE_REASONS = ["GUEST_IN_ROOM", "MATERIAL_MISSING", "WAITING_ENGINEERING", "BREAK", "OTHER"] as const;
export type PauseReason = (typeof PAUSE_REASONS)[number];
export const PauseReasonSchema = z.enum(PAUSE_REASONS);

export const NOTE_STATUS_LABELS: Record<NoteStatus, string> = {
  OPEN: "Open",
  DONE: "Done",
};

/**
 * Houseman (furniture/bed configuration) tasks — a separate concern from
 * housekeeping cleaning. TWIN_SETUP/TWIN_REVERT cover the two standard
 * bed-configuration jobs; SONSTIGES ("other") carries free text in
 * RoomTask.note for anything else.
 */
export const ROOM_TASK_TYPES = ["TWIN_SETUP", "TWIN_REVERT", "SONSTIGES"] as const;
export type RoomTaskType = (typeof ROOM_TASK_TYPES)[number];
export const RoomTaskTypeSchema = z.enum(ROOM_TASK_TYPES);

export const ROOM_TASK_STATUSES = ["OPEN", "DONE"] as const;
export type RoomTaskStatus = (typeof ROOM_TASK_STATUSES)[number];
export const RoomTaskStatusSchema = z.enum(ROOM_TASK_STATUSES);

export const ROOM_TASK_TYPE_LABELS: Record<RoomTaskType, string> = {
  TWIN_SETUP: "Twin setup",
  TWIN_REVERT: "Twin revert",
  SONSTIGES: "Other",
};

/** Board colors (also documented in the README + used by the supervisor grid). */
export const STATUS_COLORS: Record<RoomStatus, string> = {
  DIRTY: "red",
  IN_PROGRESS: "blue",
  CLEAN: "yellow",
  INSPECTED: "green",
  PICKUP: "orange",
  BLOCKED: "purple",
  DEFECT_REPORTED: "amber",
  OUT_OF_ORDER: "gray",
  OUT_OF_SERVICE: "gray",
  GREEN_OPT_OUT: "teal",
};

export const STATUS_LABELS: Record<RoomStatus, string> = {
  DIRTY: "Dirty",
  IN_PROGRESS: "In Progress",
  CLEAN: "Clean · To Inspect",
  INSPECTED: "Inspected · Released",
  PICKUP: "Pickup / Rework",
  BLOCKED: "Blocked",
  DEFECT_REPORTED: "Defect Reported",
  OUT_OF_ORDER: "Out of Order",
  OUT_OF_SERVICE: "Out of Service",
  GREEN_OPT_OUT: "Green Opt-Out",
};

/** Default escalation thresholds — overridable via the Setting table. */
export const DEFAULT_SETTINGS = {
  blockedRecheckMinutes: 20, // re-check a DND/BLOCKED room after N minutes
  welfareCheckMinutes: 120, // DND older than N minutes => welfare-check reminder
  etaWarningMinutes: 45, // arrival ETA within N minutes & room not INSPECTED => alert
  releaseQueueBacklogThreshold: 5, // CLEAN rooms waiting for inspection => supervisor alert (F10: je Supervisor/Etagen)
  etaRepeatMinutes: 15, // F10: „Anreise gefährdet/überfällig“ wiederholen, bis das Zimmer freigegeben ist
  pauseTargetMinutes: 30, // F12: Soll-Pausenlänge — ab dann Meldung an den Etagen-Supervisor, ab +15 Min. auch an den DM
  orphanReminderMinutes: 30, // F10: Erinnerung an Supervisor, solange verwaiste Zimmer nicht umverteilt sind
  shiftEndWarnMinutes: 30, // F10: so viele Minuten vor dem persönlichen Schichtende offene Zimmer melden
  // Morning-planning staffing guideline (see src/lib/assignment/staffing.ts).
  // 10-12 rooms/attendant is a house standard, not a law of nature — a
  // property with a heavier mix of suites, or a lean skeleton crew on a
  // Sunday, may need a different band. roomsPerAttendantMax is a hard
  // ceiling (planAssignments never exceeds it); roomsPerAttendantMin sizes
  // how much work the plan realistically takes on before offering to defer.
  roomsPerAttendantMin: 10,
  roomsPerAttendantMax: 12,
  attendantPoolMax: 10, // realistic upper end of the Room Attendant roster
  // Guest screen (Prompt G2 Teil 2): a pre-arrival stayToken keeps working
  // this many minutes after Stay.checkOut, so a late-departing guest isn't
  // locked out mid-checkout.
  guestStayTokenGraceMinutes: 120,
  // Guest screen rate limit: max write requests (DND/clean/defect/contact/
  // note, combined) per room+IP per rolling hour — see src/lib/guest/rateLimit.ts.
  guestRateLimitPerHour: 5,
  // DSGVO: guest-originated data (closed GuestRequest tickets, guest-authored
  // RoomNote freetext, guest-reported Defect photos) is purged this many days
  // after creation — see src/lib/guestDataRetention.ts.
  guestDataRetentionDays: 30,
  // Zimmer, die das Hotel tatsächlich hat (Opera-Forecast: Auslastung ≈ belegt ÷ (Zimmer − OOO)).
  // Das Hotel hat 145 Zimmer; der Grundriss (HOTEL) enthält seit F11 genau die offizielle Zimmerliste v2.1 (145).
  roomInventory: 145,
  // DSGVO (M3): Uhrzeit (Europe/Berlin, volle Stunde), zu der jeden Abend alle Gastdaten gelöscht werden.
  guestPurgeHour: 22,
  // Aufenthalte (Stay) ohne Namen werden so viele Tage nach der Abreise ganz gelöscht.
  guestStayDeleteDays: 30,
  // M2b — Zuteilungsvorschlag (docs/autoplan.md). Gewichte der Kostenfunktion: Setting "autoplanWeight.<name>".
  autoplanMaxFloors: 2, // höchstens so viele Etagen je Housekeeper (weich)
  // Planung L1 (Meeting 13.11.): Zeit hängt nur am Credit (1 Credit = minutesPerCredit Minuten), nicht an der Art — die alte
  // Regel „Bleiber = 0,7 Abreise“ entfällt. Die Faktoren bleiben einstellbar, Standard 1 = gleiche Zeit je Credit.
  stayoverFactor: 1,
  stayoverLaundryFactor: 1,
  autoplanManyTraces: 2, // ab so vielen offenen Traces gilt ein Zimmer als anspruchsvoll
  minutesPerCredit: 40, // Planung L1: 1 Credit = 40 min (1,5 = 60 · 1,75 = 70 · 2 = 80 · 3,5 = 140); Start-Schätzung bis Messwerte da sind
  earlyFinishMinutes: 45, // "früher fertig": geschätzte Restzeit darunter
  redistributionMaxMoves: 4, // höchstens so viele Zimmer je Umverteilungsvorschlag
  // Chat-Hub: Nachrichten werden so viele Tage nach dem Senden gelöscht (stündlich + Nachtlöschung, src/lib/chat/retention.ts).
  chatRetentionDays: 14,
  statusRewindMinutes: 10, // Housekeeper darf den eigenen letzten Statusschritt so lange zurückspulen (src/lib/rooms/rewind.ts)
  // Plan-1b (Antwort Simon Nov. 2026): Zimmerzahl ist das Hauptziel, je Typ (nicht mehr je Stufe):
  // Vollzeit 10–13, Teilzeit 6–9, Azubi 6–8 Zimmer. Credits beschreiben nur noch die Zimmerkategorie (Gegenprobe).
  // Planung L1 (Meeting 13.11.): „Max“ = Ziel, möglichst nicht überschreiten (weich): Vollzeit 11, Teilzeit/Azubi 7 Zimmer.
  // „Min“ = Untergrenze ohne Warnung. Springer (EXTERN) rechnen wie Vollzeit.
  roomsVzMin: 10, roomsVzMax: 11,
  roomsTzMin: 6, roomsTzMax: 7,
  roomsAzMin: 6, roomsAzMax: 7,
  // Planung L1: Credit-Ziel der Kraft = Zimmer-Ziel × Ø Credit des Tages, Toleranz ± creditTolerance.
  creditTolerance: 1.5,
  // Planung L1: höchstens so viele Suiten je Housekeeper (weich, Warnung). Suite = Zimmer ab suiteMinCredit Credits
  // (Standard 1,5 = Junior Suite und größer).
  maxSuitesPerHk: 2,
  suiteMinCredit: 1.5,
  // Planung L1 (Regel 11): 1 = bei Krankmeldung automatisch einen Umverteilungs-Vorschlag erzeugen; 0 (Standard) = aus,
  // der Supervisor verteilt von Hand.
  redistributeOnAbsence: 0,
  // Etagen-Vorschlag aus tatsächlichen Einsätzen (src/lib/planung/floorTeam.ts):
  // Etage vorschlagen, wenn die Person an ≥ floorSuggestMinDays der letzten floorSuggestWindow Einsatztage dort war.
  floorSuggestWindow: 5,
  floorSuggestMinDays: 3,
  // Warnung „Stufe 1 auf anspruchsvoller Etage": ab diesem Anteil anspruchsvoller Zimmer (VIP, Suite, Allergiker, viele Traces).
  floorDemandingWarnShare: 0.3,
  // Betrieb L2 (Punkt 3): Abreise gilt als Late Check-out, wenn sie nach so vielen Minuten nach Mitternacht liegt (660 = 11:00).
  lateCheckoutAfterMinutes: 660,
  // Betrieb L2 (Punkt 4): ab dieser vollen Stunde (Berlin) Erinnerung bei DND „Karte ans Zimmer hängen – nicht gereinigt“.
  dndReminderHour: 12,
  // H3 Lernen aus Planungsänderungen (src/lib/learning/patterns.ts): Muster ab learnMinDays der letzten learnWindow Planungstage,
  // Auslaufen nach learnExpireDays Planungstagen ohne Beobachtung, Tage mit > learnStaffDropShare weniger Personal zählen nicht.
  learnWindow: 5,
  learnMinDays: 3,
  learnExpireDays: 10,
  learnStaffDropShare: 0.3,
  // H3 Arbeitsdaten (src/lib/workdata/): Mindestanzahl Messwerte, Aufbewahrung in Tagen, Schichtlänge in Minuten.
  workdataMinSamples: 5,
  workdataRetentionDays: 90,
  shiftMinutes: 450,
  // F5: Arbeitsbeginn (Stunde, Berlin) — Rückstau-Alarm und „Fortschritt hinter Plan“ erst ab dann; Schichtende = Beginn + shiftMinutes
  workStartHour: 8,
} as const;
export type SettingsShape = { -readonly [K in keyof typeof DEFAULT_SETTINGS]: number };

/** Morgen-Import der Opera-Listen (siehe src/lib/import). */
export const IMPORT_TYPES = ["FORECAST", "DEPARTURES", "ARRIVALS", "TRACES", "INHOUSE"] as const;
export type ImportType = (typeof IMPORT_TYPES)[number];
export const ImportTypeSchema = z.enum(IMPORT_TYPES);

export const IMPORT_BATCH_STATUSES = ["PREVIEW", "APPLIED", "REJECTED"] as const;
export type ImportBatchStatus = (typeof IMPORT_BATCH_STATUSES)[number];

export const IMPORT_SEVERITIES = ["CRITICAL", "WARNING", "INFO"] as const;
export type ImportSeverity = (typeof IMPORT_SEVERITIES)[number];
