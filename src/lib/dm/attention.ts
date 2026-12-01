/**
 * F12 „DM-Lagebild“: reine Regeln (client-sicher, ohne DB). Der Lader `attentionData.ts` liefert die Eingaben, die Route
 * `GET /api/dm/attention` das Ergebnis. Zeit kommt immer von außen (`now` = Simulationsuhr). Gastname nur als Kurzname
 * (`shortGuestName`) am Anreise-Eintrag (`guest`, F12b) — nie in `vars` (die könnten in Meldungen/Logs landen).
 */

export type AttentionKind =
  | "ARRIVAL_OVERDUE"
  | "ARRIVAL_AT_RISK"
  | "ORPHANED"
  | "GUEST_REQUEST"
  | "PAUSE_OVER"
  | "BEHIND_PLAN"
  | "BACKLOG"
  | "FLOOR_NO_SUP"
  | "STAFF_NO_FLOOR";

export type AttentionSeverity = "critical" | "warning" | "info";

export interface AttentionItem {
  key: string;
  kind: AttentionKind;
  severity: AttentionSeverity;
  /** Antippen öffnet das Zimmer … */
  roomId?: string;
  roomNumber?: string;
  floor?: number;
  /** … oder die Person. */
  userId?: string;
  name?: string;
  /** Seit wann (ISO) — für die Sortierung innerhalb derselben Dringlichkeit. */
  since?: string;
  /** Werte für den Anzeigetext (`dmAttention.<kind>`). */
  vars: Record<string, string | number>;
  /** F12b (Simon 5): Kurzname des Gastes bei Anreisen — nur Anzeige für Supervisor/DM, nie in Meldungen/Logbuch. */
  guest?: string;
}

export interface AttentionInput {
  now: Date;
  etaWarningMinutes: number;
  pauseTargetMinutes: number;
  backlogThreshold: number;
  arrivals: { id: string; roomId: string; number: string; floor: number; eta: Date; vip: boolean; roomStatus: string; guest?: string | null }[];
  orphaned: { roomId: string; number: string; floor: number; hkId: string; hkName: string; reason: string }[];
  guestRequests: { id: string; roomId: string; number: string; floor: number; kind: string; status: string; createdAt: Date; assignedToName: string | null }[];
  pauses: PauseInfo[];
  /** Freigabe offen (CLEAN) je Etage. */
  releaseByFloor: Map<number, number>;
  floorsWithoutSupervisor: number[];
  staffWithoutFloor: { id: string; name: string; role: "SUP" | "HM" }[];
  /** Letzte Meldung „Fortschritt hinter Plan“ (heute, noch aktuell). */
  behindPlan: { at: Date; vars: Record<string, string | number> } | null;
}

export interface PauseInfo { id: string; userId: string; name: string; since: Date; reason: string | null; roomId: string | null; number: string | null; floor: number | null }

const SEVERITY_RANK: Record<AttentionSeverity, number> = { critical: 0, warning: 1, info: 2 };
/** Gleiche Dringlichkeit: diese Reihenfolge der Arten, dann das älteste zuerst. */
const KIND_RANK: Record<AttentionKind, number> = {
  ARRIVAL_OVERDUE: 0, ORPHANED: 1, PAUSE_OVER: 2, ARRIVAL_AT_RISK: 3, GUEST_REQUEST: 4, BEHIND_PLAN: 5, BACKLOG: 6, FLOOR_NO_SUP: 7, STAFF_NO_FLOOR: 8,
};

/** Kinds eines Gastwunschs, die eine Handlung brauchen (DND steht in der DND-Kachel, Green ist nur ein Hinweis). */
export const ACTIONABLE_GUEST_KINDS = ["CLEAN_REQUEST", "CONTACT"] as const;

export const minutesBetween = (from: Date, to: Date) => Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60_000));

/** Pause über Soll: ab `target` an den Supervisor, ab `target + 15` auch an den DM. */
export const PAUSE_DM_EXTRA_MINUTES = 15;
export function pauseStage(minutes: number, target: number): "none" | "supervisor" | "dm" {
  if (minutes >= target + PAUSE_DM_EXTRA_MINUTES) return "dm";
  if (minutes >= target) return "supervisor";
  return "none";
}

export function attentionItems(x: AttentionInput): AttentionItem[] {
  const items: AttentionItem[] = [];
  const nowMs = x.now.getTime();

  for (const a of x.arrivals) {
    if (a.roomStatus === "INSPECTED") continue;
    const diff = Math.round((a.eta.getTime() - nowMs) / 60_000);
    if (diff <= 0) {
      items.push({ key: `arr:${a.id}`, kind: "ARRIVAL_OVERDUE", severity: "critical", roomId: a.roomId, roomNumber: a.number, floor: a.floor, since: a.eta.toISOString(), vars: { n: a.number, floor: a.floor, min: -diff, vip: a.vip ? 1 : 0 }, ...(a.guest ? { guest: a.guest } : {}) });
    } else if (diff <= x.etaWarningMinutes) {
      items.push({ key: `arr:${a.id}`, kind: "ARRIVAL_AT_RISK", severity: a.vip ? "critical" : "warning", roomId: a.roomId, roomNumber: a.number, floor: a.floor, since: a.eta.toISOString(), vars: { n: a.number, floor: a.floor, min: diff, vip: a.vip ? 1 : 0 }, ...(a.guest ? { guest: a.guest } : {}) });
    }
  }

  for (const o of x.orphaned) {
    items.push({ key: `orph:${o.roomId}`, kind: "ORPHANED", severity: "critical", roomId: o.roomId, roomNumber: o.number, floor: o.floor, name: o.hkName, vars: { n: o.number, floor: o.floor, name: o.hkName, reason: o.reason } });
  }

  for (const g of x.guestRequests) {
    if (!(ACTIONABLE_GUEST_KINDS as readonly string[]).includes(g.kind) || !["RECEIVED", "IN_PROGRESS"].includes(g.status)) continue;
    items.push({
      key: `gr:${g.id}`, kind: "GUEST_REQUEST", severity: g.status === "RECEIVED" ? "warning" : "info", roomId: g.roomId, roomNumber: g.number, floor: g.floor,
      since: g.createdAt.toISOString(), vars: { n: g.number, floor: g.floor, kind: g.kind, min: minutesBetween(g.createdAt, x.now) },
    });
  }

  for (const p of x.pauses) {
    const min = minutesBetween(p.since, x.now);
    const stage = pauseStage(min, x.pauseTargetMinutes);
    if (stage === "none") continue;
    items.push({
      key: `pause:${p.id}`, kind: "PAUSE_OVER", severity: stage === "dm" ? "critical" : "warning", userId: p.userId, name: p.name,
      roomId: p.roomId ?? undefined, roomNumber: p.number ?? undefined, floor: p.floor ?? undefined, since: p.since.toISOString(),
      vars: { name: p.name, min, n: p.number ?? "—" },
    });
  }

  if (x.behindPlan) items.push({ key: "behind", kind: "BEHIND_PLAN", severity: "warning", since: x.behindPlan.at.toISOString(), vars: x.behindPlan.vars });

  for (const [floor, n] of [...x.releaseByFloor].sort((a, b) => a[0] - b[0])) {
    if (n >= x.backlogThreshold) items.push({ key: `backlog:${floor}`, kind: "BACKLOG", severity: "warning", floor, vars: { floor, n } });
  }

  for (const f of x.floorsWithoutSupervisor) items.push({ key: `nosup:${f}`, kind: "FLOOR_NO_SUP", severity: "warning", floor: f, vars: { floor: f } });
  for (const s of x.staffWithoutFloor) items.push({ key: `nofloor:${s.id}`, kind: "STAFF_NO_FLOOR", severity: "info", userId: s.id, name: s.name, vars: { name: s.name, role: s.role } });

  return items.sort((a, b) =>
    SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
    || KIND_RANK[a.kind] - KIND_RANK[b.kind]
    || (a.since ?? "").localeCompare(b.since ?? "")
    || (a.roomNumber ?? "").localeCompare(b.roomNumber ?? "", undefined, { numeric: true }));
}

/** Housekeeperin auf den Etagen eines Supervisors (F12b): heutige Zimmer dort, davon fertig, gerade in Arbeit, Pause. */
export interface SupervisorCardHk { id: string; name: string; total: number; done: number; working: string | null; pausedSince: string | null }

/**
 * Supervisor-Karte: Etagen, letzte Prüfung, offene Freigaben, Planverzug (Zimmer hinter dem linearen Tagesplan) und
 * (F12b, Simon 6) der genaue Stand seiner Etagen: zu reinigen/fertig/offen (Regeln aus `dayNumbers.ts`), heute geprüft,
 * DND, offene Mängel, offene Gastwünsche und die Housekeeperinnen dort mit Fortschritt.
 */
export interface SupervisorCard {
  id: string;
  name: string;
  floors: number[];
  lastInspection: string | null;
  openReleases: number;
  delay: number;
  pausedSince: string | null;
  toClean: number;
  cleaned: number;
  inspectedToday: number;
  dnd: number;
  openDefects: number;
  openRequests: number;
  housekeepers: SupervisorCardHk[];
}

/** Weiterleitungs-Ziel für Gastwünsche (F12b): Personen des Tagesteams; `suggested` = HK des Zimmers / Supervisor der Etage. */
export interface ForwardTarget { id: string; name: string; role: "HK" | "SUP" | "HM" }

/**
 * Planverzug in Zimmern: bis jetzt erwartet = zu reinigen × (verstrichener Anteil der Schicht), minus fertig. Vor Arbeitsbeginn 0,
 * nie negativ. Dieselbe Idee wie „Fortschritt hinter Plan“, nur je Etagengruppe und als Zahl statt Meldung.
 */
export function planDelay(toClean: number, done: number, start: Date, end: Date, now: Date): number {
  if (now <= start || toClean <= 0) return 0;
  const share = Math.min(1, (now.getTime() - start.getTime()) / Math.max(1, end.getTime() - start.getTime()));
  return Math.max(0, Math.floor(toClean * share) - done);
}

/** DND-Eintrag für die Kachel: wer gesetzt hat (Gast oder Name der Kraft) und seit wann. */
export interface DndInfo { roomId: string; number: string; floor: number; source: "GUEST" | "STAFF" | "BOTH"; setBy: string | null; since: string | null }

export interface AttentionPayload {
  now: string;
  items: AttentionItem[];
  guestRequests: { id: string; roomId: string; number: string; floor: number; kind: string; status: string; createdAt: string; assignedTo: { id: string; name: string } | null; suggested: string[] }[];
  /** F12b: Tagesteam als Weiterleitungs-Ziele (Supervisor zuerst). */
  forwardTargets: ForwardTarget[];
  dnd: DndInfo[];
  /** Aktive Pausen je Person (älteste zuerst). */
  pauses: { userId: string; name: string; since: string; reason: string | null; roomNumber: string | null }[];
  supervisors: SupervisorCard[];
  pauseTargetMinutes: number;
}
