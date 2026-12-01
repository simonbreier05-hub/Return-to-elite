"use client";
import { now as clockNow, nowMs as clockMs } from "@/lib/clock";

import RoomWindowActions from "@/components/roles/RoomWindowActions";
import LiveRoomModal from "@/components/lists/LiveRoomModal";
import { sortReleaseQueue } from "@/lib/ui/supervisorHub";
import BlockedRoomsCard from "@/components/BlockedRoomsCard";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/components/api";
import { guestStillInText } from "@/lib/ui/guestPresence";
import { useSocket } from "@/components/useSocket";
import { useCoalescedRefetch } from "@/components/useCoalescedRefetch";
import Collapsible from "@/components/Collapsible";
import type { ThreadNote } from "@/components/NoteThread";
import PriorityBanner from "@/components/PriorityBanner";
import RoomTaskModal from "@/components/RoomTaskModal";
import SupervisorGlance from "@/components/SupervisorGlance";
import SupervisorFeed from "@/components/SupervisorFeed";
import ErrorBoundary from "@/components/ErrorBoundary";
import { DetailContainer } from "@/components/shell/DetailContainer";
import { HkDefectDialog, HkNoteThread } from "@/components/hk/HkParts";
import { Banner, Button, Field, FilterChip, GlassCard, Glyph } from "@/components/ui";
import { SupervisorHub, type HubTile } from "@/components/supervisor/SupervisorHub";
import { OooDialog, ReworkDialog, SupervisorRoomDetail } from "@/components/supervisor/SupervisorRoomDetail";
import { GlassSelect, ReleaseQueueCard, StatusLegend, StatusTile } from "@/components/supervisor/SupervisorParts";
import { GlassRedistribution } from "@/components/supervisor/GlassRedistribution";
import {
  BLOCK_REASON_SHORT,
  type BlockReason,
  type NoteStatus,
  type RoomStatus,
} from "@/lib/domain";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { errorText } from "@/lib/i18n/errorText";
import type { TKey } from "@/lib/i18n/translations";
import HubMissingNotice, { type HubState } from "@/components/HubMissingNotice";
import StaffingRequestButton from "@/components/team/StaffingRequestButton";
import { TILE_UI } from "@/lib/ui/room-tile";
import { SupervisorCards } from "@/components/dutymanager/SupervisorCards";
import { useDmAttention } from "@/components/dutymanager/useDmAttention";
import type { SupervisorCard } from "@/lib/dm/attention";
import { withoutLeadingSymbol } from "@/lib/ui/hkHub";
import {
  roomCreditOf,
  roomGroups,
  rosterEntries,
  SUP_KPI_STATUS,
  supervisorKpis,
  tileStateOf,
  type CreditSettings,
  type SupKpi,
} from "@/lib/ui/supervisorHub";

interface Note {
  id: string;
  body: string;
  status: NoteStatus;
  author: { name: string; role: string };
  createdAt: string;
  roomId?: string;
}

interface Room {
  id: string;
  number: string;
  floor: number;
  section: string;
  type: string;
  status: RoomStatus;
  statusSince: string;
  blockReason?: string | null;
  reworkNote?: string | null;
  oooUntil?: string | null;
  occupancy?: string | null;
  isCheckoutToday: boolean;
  routeOrder?: number | null;
  openNotesCount: number;
  assignedTo?: { id: string; name: string; dailyNumber?: number | null } | null;
  arrivals: { guestName: string; eta?: string | null; vip: boolean; neededNow: boolean }[];
  notes: Note[];
  defects: { id: string; category: string; note: string; workOrder?: { status: string } | null }[];
  /** Open guest "Bitte nicht stören" request (Prompt G2 Teil 4) — never Room.status/blockReason. */
  guestDndActive?: boolean;
}

interface Attendant {
  id: string;
  name: string;
  section?: string | null;
  currentRoomId?: string | null;
  lastSeenAt?: string | null;
  dailyNumber?: number | null;
}

/** "#3 Maria Silva" when today's plan has assigned a short radio number, otherwise just the name. */
function attendantLabel(a: { name: string; dailyNumber?: number | null }): string {
  return a.dailyNumber ? `#${a.dailyNumber} ${a.name}` : a.name;
}

const LEGEND: RoomStatus[] = [
  "DIRTY", "IN_PROGRESS", "CLEAN", "INSPECTED", "PICKUP", "BLOCKED",
  "DEFECT_REPORTED", "OUT_OF_ORDER", "OUT_OF_SERVICE", "GREEN_OPT_OUT",
];

/** Matches the KPI card's own "backlog" accent below — one number, used both
 * to flag the stat card and to decide the priority banner's urgency tone. */
const RELEASE_QUEUE_BACKLOG = 5;

/** Zimmer mit Problemen (Simon-Feedback 18.11.): gesperrt, blockiert, Gast-DND oder offener Mangel. */
const isProblemRoom = (r: Room) =>
  ["BLOCKED", "OUT_OF_ORDER", "OUT_OF_SERVICE", "DEFECT_REPORTED"].includes(r.status) || !!r.guestDndActive || r.defects.some((d) => d.workOrder?.status !== "RESOLVED");

/** mode: „home“ = Übersicht, „release“ = Freigabe-Warteschlange, „problems“ = Zimmer mit Problemen (eigene Menüpunkte). */
export default function SupervisorView({ isDutyManager, mode = "home" }: { isDutyManager: boolean; mode?: "home" | "release" | "problems" }) {
  const { t } = useLocale();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [attendants, setAttendants] = useState<Attendant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Simon-Feedback 19.11.: „Alle Anpassungen öffnen“ — dasselbe volle Zimmerfenster wie im Grundriss (Status, Zuteilung, DND, Traces …)
  const [fullRoomId, setFullRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticker, setTicker] = useState<string | null>(null);
  const [busyRoomId, setBusyRoomId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: "rework" | "ooo" | "roomTask" | "defect"; room: Room } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RoomStatus | "ALL">("ALL");
  const [floorFilter, setFloorFilter] = useState<number | "ALL">("ALL");
  const [attendantFilter, setAttendantFilter] = useState<string>("ALL");
  const [guestDndOnly, setGuestDndOnly] = useState(false);
  // Non-null when the server scoped this board to the signed-in supervisor's
  // assigned floor(s) — see GET /api/rooms. Null for duty_manager (never
  // scoped) and for a supervisor with no floors assigned yet (fails open).
  const [floorScope, setFloorScope] = useState<number[] | null>(null);
  const [hub, setHub] = useState<HubState | null>(null);
  const router = useRouter();
  // „Team heute“ (D3): gewählte Kraft; Credits je Zimmer wie im Grundriss (Einstellungen + Wäschewechsel aus dem Tagesplan).
  const [selectedAttendantId, setSelectedAttendantId] = useState<string | null>(null);
  const [creditSettings, setCreditSettings] = useState<CreditSettings | null>(null);
  const [laundryIds, setLaundryIds] = useState<Set<string>>(new Set());
  const [minutesPerCredit, setMinutesPerCredit] = useState(0);

  const load = useCallback(async () => {
    const data = await api<{ rooms: Room[]; attendants: Attendant[]; floorScope: number[] | null; hub?: HubState }>("/api/rooms");
    setRooms(data.rooms);
    setHub(data.hub ?? null);
    setAttendants(data.attendants);
    setFloorScope(data.floorScope);
  }, []);

  // Nur Anzeige (Credits in „Team heute“): dieselben Quellen wie der Grundriss, Fehler lassen die Credits leer (0).
  const loadCredits = useCallback(async () => {
    const [settings, day] = await Promise.all([
      api<{ roomTypeCredits: Record<string, number>; minutesPerCredit?: number }>("/api/settings").catch(() => null),
      api<{ numbers: { laundryDue: { ids: string[] } | null } | null }>("/api/day-numbers").catch(() => null),
    ]);
    if (settings) setCreditSettings({ roomTypeCredits: settings.roomTypeCredits });
    if (settings?.minutesPerCredit) setMinutesPerCredit(settings.minutesPerCredit);
    if (day) setLaundryIds(new Set(day.numbers?.laundryDue?.ids ?? []));
  }, []);

  useEffect(() => {
    load();
    void loadCredits();
  }, [load, loadCredits]);
  const creditsSoon = useCoalescedRefetch(loadCredits, 4000);

  // Arrivals are nested inside the room payload and cannot be patched from an
  // arrival event alone, so those fall back to a coalesced refetch.
  const refetchSoon = useCoalescedRefetch(load, 2000);
  // F12 (V3-A1-08/11): Supervisor-Karten + laufende Pausen für „Team heute“ (live, eigene Ereignisse).
  const supTeam = useDmAttention<{ supervisors: SupervisorCard[]; pauses: { userId: string; since: string }[] }>("/api/team/supervisors");
  const pausedSince = useMemo(() => Object.fromEntries((supTeam.data?.pauses ?? []).map((x) => [x.userId, x.since])), [supTeam.data]);

  useSocket({
    "app:resync": () => { refetchSoon(); creditsSoon(); },
    // Tagesplan im Planungshub berechnet/geändert → Board neu laden (auch der erste Plan des Tages).
    "dayplan:updated": () => { refetchSoon(); creditsSoon(); },
    // Patch the changed room in place. The broadcast carries only scalar room
    // fields plus assignedTo, so spreading it preserves the nested arrivals,
    // notes and defects already held in state.
    "room:update": (p: { room: Room }) => {
      setRooms((prev) => {
        const known = prev.some((r) => r.id === p.room.id);
        if (!known) {
          refetchSoon();
          return prev;
        }
        return prev.map((r) => (r.id === p.room.id ? { ...r, ...p.room } : r));
      });
    },
    "room:status": (p: { number: string; from: string; to: string; by: string }) => {
      setTicker(`${p.number}: ${p.from} → ${p.to} (${p.by})`);
      setTimeout(() => setTicker(null), 6000);
    },
    "attendant:location": (p: { userId: string; roomId: string }) => {
      setAttendants((prev) =>
        prev.map((a) => (a.id === p.userId ? { ...a, currentRoomId: p.roomId, lastSeenAt: clockNow().toISOString() } : a))
      );
    },
    // S1: Live-Nachricht ohne Notiztext — den Text lädt die geschützte API nach.
    "note:new": () => refetchSoon(),
    // A toggle may land on a note outside the 3-item preview window, so the
    // preview is patched directly for instant feedback but openNotesCount —
    // an aggregate over the *full* thread — is left to the coalesced refetch.
    "note:update": (p: { note: Note }) => {
      setRooms((prev) =>
        prev.map((r) =>
          r.id === p.note.roomId ? { ...r, notes: r.notes.map((n) => (n.id === p.note.id ? { ...n, ...p.note } : n)) } : r
        )
      );
      refetchSoon();
    },
    "arrival:update": () => refetchSoon(),
    // A whole plan changed at once — one refetch instead of 145 patches.
    "assignments:applied": () => refetchSoon(),
    // Guest DND/clean/contact requests (Prompt G2 Teil 4) — a coalesced
    // refetch is simplest here: guestDndActive/guestRequests aren't part of
    // the scalar room:update payload, and this fires rarely enough that a
    // full refetch is cheap.
    "guestrequest:new": () => refetchSoon(),
    "guestrequest:update": () => refetchSoon(),
  });

  /**
   * The grid is filtered; the KPIs above it are not. A supervisor narrowing to
   * floor 3 still needs the house-wide release count to stay honest.
   */
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (mode === "problems" && !isProblemRoom(room)) return false;
      if (statusFilter !== "ALL" && room.status !== statusFilter) return false;
      if (floorFilter !== "ALL" && room.floor !== floorFilter) return false;
      if (attendantFilter === "NONE" && room.assignedTo) return false;
      if (attendantFilter !== "ALL" && attendantFilter !== "NONE" && room.assignedTo?.id !== attendantFilter) return false;
      if (guestDndOnly && !room.guestDndActive) return false;
      if (!q) return true;
      return (
        room.number.toLowerCase().includes(q) ||
        room.section.toLowerCase().includes(q) ||
        room.assignedTo?.name.toLowerCase().includes(q) ||
        room.arrivals.some((a) => a.guestName.toLowerCase().includes(q))
      );
    });
  }, [rooms, search, statusFilter, floorFilter, attendantFilter, guestDndOnly, mode]);

  const filtersActive =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    floorFilter !== "ALL" ||
    attendantFilter !== "ALL" ||
    guestDndOnly;

  const guestDndCount = rooms.filter((r) => r.guestDndActive).length;
  const byFloor = useMemo(() => {
    const map = new Map<number, Room[]>();
    for (const room of visible) {
      if (!map.has(room.floor)) map.set(room.floor, []);
      map.get(room.floor)!.push(room);
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [visible]);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const selected = selectedId ? roomById.get(selectedId) ?? null : null;

  const releaseQueue = rooms.filter((r) => r.status === "CLEAN");
  const blockedCount = rooms.filter((r) => r.status === "BLOCKED").length;

  /** Single place where a status change is issued, so busy-state and error handling are consistent. */
  const act = async (room: Room, status: RoomStatus, extra: Record<string, unknown> = {}) => {
    if (busyRoomId) return; // guards against a double tap while a request is in flight
    // F6-Nachtrag (M19): Fertigmelden durch Supervisor/DM — Wäschewechsel wie bei der Housekeeperin einmal bestätigen, nie automatisch
    if ((status === "CLEAN" || status === "INSPECTED") && room.status !== "CLEAN" && room.status !== "INSPECTED" && extra.laundryChanged === undefined && laundryIds.has(room.id)) {
      extra = { ...extra, laundryChanged: window.confirm(t("hk.laundryConfirm", { n: room.number })) };
    }
    setBusyRoomId(room.id);
    setError(null);
    try {
      const res = await api<{ room: Room }>(`/api/rooms/${room.id}/status`, { body: { status, ...extra } });
      // Apply immediately; the socket echo will simply re-apply the same values.
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? { ...r, ...res.room } : r)));
    } catch (e) {
      if (e instanceof ApiError && e.code === "GUEST_STILL_IN_ROOM" && !extra.confirmGuestPresent) {
        // F3 (H10): Freigabe/Start trotz Vorgast nur nach Rückfrage mit Klartext
        setBusyRoomId(null);
        if (window.confirm(guestStillInText(t, room.number, e.data?.lateCheckout as string | null | undefined))) await act(room, status, { ...extra, confirmGuestPresent: true });
        return;
      }
      setError(`${room.number}: ${errorText(e, t)}`);
    } finally {
      setBusyRoomId(null);
    }
  };

  /**
   * Aufgabe C (v4): dashboard tiles (KPIs, priority banner chips) are
   * clickable and jump straight to the matching filtered board — e.g. the
   * "Blocked" tile shows only BLOCKED rooms. `null` clears the status filter
   * instead (used by tiles that summarize the whole board, e.g. progress).
   */
  const gridRef = useRef<HTMLDivElement>(null);
  const focusStatus = (status: RoomStatus | null) => {
    setStatusFilter(status ?? "ALL");
    setFloorFilter("ALL");
    setAttendantFilter("ALL");
    setSearch("");
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Betrieb L2 (Punkt 5): „Alle freigeben“ entfernt — jedes Zimmer wird einzeln abgenommen (act(room, "INSPECTED")).

  // ── D3: Anzeige-Daten für die Glas-Übersicht (nur Darstellung, Regeln in src/lib/ui/supervisorHub.ts) ──
  const kpis = useMemo(() => supervisorKpis(rooms), [rooms]);
  const creditOf = useCallback(
    (roomId: string) => {
      const r = roomById.get(roomId);
      return r ? roomCreditOf(r, laundryIds.has(r.id), creditSettings) : 0;
    },
    [roomById, laundryIds, creditSettings]
  );
  // „Team heute“ = Kräfte mit heutigen Zimmern (ohne Zimmer: nichts zu zeigen; Zuteilen nur im Grundriss).
  const roster = useMemo(() => rosterEntries(attendants, rooms, creditOf).filter((r) => r.total > 0), [attendants, rooms, creditOf]);
  const activeAttendantId = roster.some((r) => r.id === selectedAttendantId) ? selectedAttendantId : null;
  const groups = useMemo(
    () =>
      activeAttendantId
        ? roomGroups(rooms, activeAttendantId).map(({ group, rooms: list }) => ({
            group,
            tiles: list.map((r): HubTile => ({ id: r.id, number: r.number, state: tileStateOf(r), hint: t(`status.${r.status}` as TKey) })),
          }))
        : [],
    [rooms, activeAttendantId, t]
  );
  // Übersicht ohne Live-Board: Kennzahl öffnet die passende Seite (Freigabe, Probleme, sonst Grundriss)
  const onKpi = (k: SupKpi) => {
    const s = SUP_KPI_STATUS[k] as RoomStatus | null;
    if (mode === "problems") return focusStatus(s);
    if (s === "CLEAN") return router.push("/supervisor/release");
    if (k === "dnd" || k === "defects" || (s && ["BLOCKED", "OUT_OF_ORDER", "DEFECT_REPORTED"].includes(s))) return router.push("/supervisor/problems");
    router.push("/floor-plan");
  };

  const notices = (
    <>
      <GlassRedistribution />
      <HubMissingNotice hub={hub} planner />
      {/* F11 (V3-A1-10): Supervisor fordert beim DM zusätzliches Personal an */}
      {!isDutyManager && <StaffingRequestButton />}
      {ticker && <Banner tone="accent" icon="zap" title={ticker} />}
      {error && (
        <div role="alert">
          <Banner tone="warning" title={error} />
        </div>
      )}
    </>
  );

  const release = (
    <ReleaseQueueCard
      rooms={sortReleaseQueue(releaseQueue.map((r) => ({
        id: r.id,
        number: r.number,
        waitingMin: Math.round((clockMs() - new Date(r.statusSince).getTime()) / 60000),
        // F6 (M11): die dringendste Anreise des Zimmers zählt (Sofort vor früher Zeit)
        arrival: [...r.arrivals].filter((a) => !a.eta || clockMs() - new Date(a.eta).getTime() < 12 * 3_600_000).sort((a, b) => Number(b.neededNow) - Number(a.neededNow) || (a.eta ?? "9").localeCompare(b.eta ?? "9"))[0] ?? null,
      })))}
      busyRoomId={busyRoomId}
      onRelease={(id) => { const room = roomById.get(id); if (room) void act(room, "INSPECTED"); }}
      onRework={(id) => { const room = roomById.get(id); if (room) setDialog({ kind: "rework", room }); }}
      onOpen={setSelectedId}
    />
  );

  // Weitere Bereiche unter „Team heute“ (D3b: alle im Glas-Design, Inhalt und Verhalten unverändert).
  const below = (
    <>
      {/* Dauerhafte Hinweise (Etagen-Bereich) unter „Team heute“, damit Kennzahlen und Team oben stehen (Figma) */}
      {floorScope && <Banner tone="info" icon="info" title={t("supervisor.floorScopeNotice", { floors: floorScope.join(", ") })} />}
      <PriorityBanner
        items={[
          {
            count: releaseQueue.length,
            label: t("priority.releaseQueue"),
            icon: "clock",
            tone: releaseQueue.length >= RELEASE_QUEUE_BACKLOG ? "urgent" : "watch",
            onClick: () => router.push("/supervisor/release"),
          },
          { count: blockedCount, label: t("priority.blockedRooms"), icon: "ban", tone: "urgent", onClick: () => router.push("/supervisor/problems") },
        ]}
      >
        <ErrorBoundary>
          <SupervisorFeed />
        </ErrorBoundary>
      </PriorityBanner>
    </>
  );

  // Live-Board nur noch auf der Seite „Probleme“ (vorgefiltert); Etagenliste entfällt — der Grundriss deckt sie ab (Simon-Feedback 18.11.)
  const board = (
    <>
      {/* Live-Board (Status-Raster): dieselben Filter und Zimmer wie bisher, im Glas-Design (D3b). */}
      <GlassCard as="section" aria-labelledby="sup-board-title" className="flex flex-col gap-4">
        <div ref={gridRef} className="scroll-mt-4">
          <h2 id="sup-board-title" className="text-title-22 text-text-primary">{t("supervisor.problemRooms")}</h2>
          <p className="text-label text-text-muted">{t("supervisor.fiveFloorsKeys", { count: visible.length })}</p>
        </div>
        {/* Ein Zimmer unter 145 finden, ohne zu scrollen. */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <Field label={t("supervisor.searchPlaceholder")} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("supervisor.searchPlaceholder")} type="search" />
          <GlassSelect label={t("supervisor.filterByStatus")} value={statusFilter} onChange={(v) => setStatusFilter(v as RoomStatus | "ALL")}
            options={[{ value: "ALL", label: t("supervisor.allStatuses") }, ...LEGEND.map((st) => ({ value: st, label: t(`status.${st}` as TKey) }))]} />
          <GlassSelect label={t("supervisor.filterByFloor")} value={String(floorFilter)} onChange={(v) => setFloorFilter(v === "ALL" ? "ALL" : Number(v))}
            options={[{ value: "ALL", label: t("supervisor.allFloors") }, ...[...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b).map((f) => ({ value: String(f), label: t("supervisor.floorN", { floor: f }) }))]} />
          <GlassSelect label={t("supervisor.filterByAttendant")} value={attendantFilter} onChange={setAttendantFilter}
            options={[{ value: "ALL", label: t("supervisor.anyone") }, { value: "NONE", label: t("supervisor.unassigned") }, ...attendants.map((a) => ({ value: a.id, label: attendantLabel(a) }))]} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FilterChip active={guestDndOnly} onClick={() => setGuestDndOnly((v) => !v)}>
            <Glyph name="moon" size={18} className="me-2" />
            {withoutLeadingSymbol(t("shared.guestDnd"))}
          </FilterChip>
          {filtersActive && (
            <>
              <span className="text-body-16 text-text-secondary">{t("supervisor.ofTotal", { visible: visible.length, total: rooms.length })}</span>
              <FilterChip
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setFloorFilter("ALL");
                  setAttendantFilter("ALL");
                  setGuestDndOnly(false);
                }}
              >
                <Glyph name="x" size={18} className="me-2" />
                {t("supervisor.clear")}
              </FilterChip>
            </>
          )}
        </div>
        <StatusLegend
          statuses={LEGEND}
          labelOf={(st) => t(`status.${st}` as TKey)}
          markerLabels={{ vip: t("ui.marker.vip"), here: t("supHub.staffHere"), guestDnd: withoutLeadingSymbol(t("shared.guestDnd")), notes: t("supervisor.notesTitle") }}
        />
        <div>
          {byFloor.map(([floor, floorRooms]) => (
            <Collapsible
              key={`${floor}-${filtersActive}`}
              defaultOpen={filtersActive}
              summary={
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-title-22">{t("supervisor.floorN", { floor })}</span>
                  <span className="text-label text-text-muted">
                    {t("supervisor.floorReleased", { done: floorRooms.filter((r) => r.status === "INSPECTED").length, total: floorRooms.length })}
                  </span>
                </span>
              }
            >
              <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1.5">
                {floorRooms.map((room) => {
                  const attHere = attendants.find((a) => a.currentRoomId === room.id);
                  const statusLabel = t(`status.${room.status}` as TKey);
                  const sub =
                    room.status === "BLOCKED" && room.blockReason ? t(`blockReasonShort.${room.blockReason as BlockReason}` as TKey) : room.section;
                  const vip = room.arrivals.some((a) => a.vip);
                  const label = [
                    room.number,
                    statusLabel,
                    sub,
                    vip && t("ui.marker.vip"),
                    room.guestDndActive && t("shared.guestDnd"),
                    attHere && `${t("supHub.staffHere")}: ${attendantLabel(attHere)}`,
                    room.openNotesCount > 0 && `${t("supervisor.notesTitle")}: ${room.openNotesCount}`,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <StatusTile
                      key={room.id}
                      number={room.number}
                      status={room.status}
                      statusLabel={statusLabel}
                      sub={sub}
                      vip={vip}
                      guestDnd={room.guestDndActive}
                      here={!!attHere}
                      notes={room.openNotesCount}
                      busy={busyRoomId === room.id}
                      label={label}
                      onClick={() => setSelectedId(room.id)}
                    />
                  );
                })}
              </div>
            </Collapsible>
          ))}
        </div>
      </GlassCard>
    </>
  );

  const detailRoom = selected
    ? {
        ...selected,
        assignedLabel: selected.assignedTo ? attendantLabel(selected.assignedTo) : null,
        startedAt: selected.status === "IN_PROGRESS" ? selected.statusSince : null,
        estMinutes: Math.round(creditOf(selected.id) * minutesPerCredit),
      }
    : null;

  return (
    <div className="theme-glass">
      <SupervisorHub
        supervisorCards={supTeam.data ? <SupervisorCards cards={supTeam.data.supervisors} /> : null}
        pausedSince={pausedSince}
        kpis={kpis}
        onKpi={onKpi}
        roster={roster}
        selectedAttendantId={activeAttendantId}
        onSelectAttendant={(id) => setSelectedAttendantId((cur) => (cur === id ? null : id))}
        groups={groups}
        selectedRoomId={selectedId}
        onOpenRoom={setSelectedId}
        onMoveRooms={() => router.push("/floor-plan")}
        notices={notices}
        glance={<ErrorBoundary><SupervisorGlance rooms={rooms} onChanged={load} /></ErrorBoundary>}
        below={below}
        // Simon-Feedback 19.11.: Zimmer-Aktionen (vorzeitige Abreise, Zimmerwechsel) stehen im Zimmerfenster (einklappbar), nicht als Karte
        only={mode === "release" ? release : mode === "problems" ? <><BlockedRoomsCard role={isDutyManager ? "duty_manager" : "supervisor"} />{board}</> : undefined}
        detailOpen={!!detailRoom}
        detail={
          <DetailContainer open={!!detailRoom} onClose={() => setSelectedId(null)} title={detailRoom ? t("hkHub.roomTitle", { n: detailRoom.number }) : ""}>
            {detailRoom && (
              <SupervisorRoomDetail
                key={detailRoom.id}
                room={detailRoom}
                busy={busyRoomId === detailRoom.id}
                isDutyManager={isDutyManager}
                onAct={(status) => void act(detailRoom, status)}
                onOpenDialog={(kind) => setDialog({ kind, room: detailRoom })}
                extra={<>
                  {/* Review: „Alle Anpassungen“ gut sichtbar außerhalb des eingeklappten Bereichs; das Detail schließt, damit nur ein Fenster den Fokus hält */}
                  <Button variant="secondary" icon="wrench" block onClick={() => { setFullRoomId(detailRoom.id); setSelectedId(null); }}>{t("roomActions.openFull")}</Button>
                  <RoomWindowActions room={detailRoom} onChanged={() => void load()} />
                </>}
                thread={
                  <HkNoteThread
                    roomId={detailRoom.id}
                    initialNotes={detailRoom.notes}
                    onNoteAdded={(note: ThreadNote) =>
                      setRooms((prev) =>
                        prev.map((r) =>
                          r.id === note.roomId ? { ...r, notes: [note as Note, ...r.notes].slice(0, 3), openNotesCount: r.openNotesCount + 1 } : r
                        )
                      )
                    }
                    onNoteUpdated={(note: ThreadNote) => {
                      setRooms((prev) =>
                        prev.map((r) => (r.id === note.roomId ? { ...r, notes: r.notes.map((n) => (n.id === note.id ? (note as Note) : n)) } : r))
                      );
                      refetchSoon();
                    }}
                  />
                }
              />
            )}
          </DetailContainer>
        }
      />

      {dialog?.kind === "rework" && (
        <ReworkDialog
          number={dialog.room.number}
          onClose={() => setDialog(null)}
          onSubmit={async (note) => {
            setDialog(null);
            await act(dialog.room, "PICKUP", { note });
          }}
        />
      )}
      {dialog?.kind === "defect" && (
        <HkDefectDialog
          room={dialog.room.number}
          onClose={() => setDialog(null)}
          onSubmit={async (fd) => {
            await api(`/api/rooms/${dialog.room.id}/defects`, { formData: fd });
            setDialog(null);
            refetchSoon();
          }}
        />
      )}
      {dialog?.kind === "ooo" && (
        <OooDialog
          number={dialog.room.number}
          onClose={() => setDialog(null)}
          onSubmit={async (until, reason) => {
            setDialog(null);
            const body = { oooUntil: until.toISOString(), oooReason: reason };
            // F2: belegtes Zimmer / Anreise heute → Rückfrage mit Klartext, erst dann sperren (Server: 409 OCCUPIED_CONFIRM_REQUIRED)
            try {
              await api(`/api/rooms/${dialog.room.id}/status`, { body: { status: "OUT_OF_ORDER", ...body } });
              await load();
            } catch (e) {
              if (e instanceof ApiError && e.code === "OCCUPIED_CONFIRM_REQUIRED" && window.confirm(t("blocked.confirmOccupied"))) {
                await act(dialog.room, "OUT_OF_ORDER", { ...body, confirmOccupied: true });
              } else if (!(e instanceof ApiError && e.code === "OCCUPIED_CONFIRM_REQUIRED")) setError(`${dialog.room.number}: ${errorText(e, t)}`);
            }
          }}
        />
      )}
      {dialog?.kind === "roomTask" && (
        <RoomTaskModal
          room={dialog.room}
          onClose={() => setDialog(null)}
          onSubmit={async (payload) => {
            setDialog(null);
            await api("/api/roomtasks", { body: { roomId: dialog.room.id, ...payload } });
          }}
        />
      )}
      {fullRoomId && <LiveRoomModal roomRef={fullRoomId} onClose={() => setFullRoomId(null)} onChanged={() => void load()} />}
    </div>
  );
}
