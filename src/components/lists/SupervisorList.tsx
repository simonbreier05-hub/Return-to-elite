"use client";
import { now as clockNow } from "@/lib/clock";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/components/api";
import { useCoalescedRefetch } from "@/components/useCoalescedRefetch";
import { useSocket } from "@/components/useSocket";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { TKey } from "@/lib/i18n/translations";
import { usePersistedSet } from "@/components/usePersistedSet";
import LiveRoomModal from "./LiveRoomModal";
import RoomRowView, { type ListRoom } from "./RoomRowView";
import RowLegend from "./RowLegend";
import { hhmm } from "@/lib/i18n/format";
import { useGlassMode } from "@/components/shell/GlassMode";
import { Banner, Glyph, Pill, ProgressBar, RoomRow, RoomRowCompact, SectionLabel } from "@/components/ui";
import { useBreakpoint } from "@/components/shell/useBreakpoint";
import { cx, FOCUS_RING } from "@/components/ui/primitives";
import type { MarkerData } from "@/components/ui";
import { uiStatusForRoom } from "@/lib/ui/status";
import { kindPill, withoutLeadingSymbol } from "@/lib/ui/hkHub";
import { workProgress } from "@/lib/ui/workProgress";
import type { RoomStatus } from "@/lib/domain";

type Group = "PROGRESS" | "DONE" | "OPEN" | "DND" | "ARRIVAL";
const GROUPS: Group[] = ["PROGRESS", "OPEN", "DND", "ARRIVAL", "DONE"];
const GROUP_KEY: Record<Group, TKey> = {
  PROGRESS: "lists.supGroupProgress", OPEN: "lists.supGroupOpen", DND: "lists.supGroupDnd", ARRIVAL: "lists.supGroupArrival", DONE: "lists.supGroupDone",
};
type SupRoom = ListRoom & { group: Group; changed: boolean };
interface Hk { id: string; name: string; dailyNumber: number | null; progress: { done: number; total: number; credits: number; creditsDone: number }; rooms: SupRoom[] }
interface Data {
  date: string | null; floors: number[]; noFloors: boolean; dataAsOf: string | null;
  housekeepers: Hk[]; unassigned: SupRoom[]; attendants: { id: string; name: string; dailyNumber: number | null }[];
}
const label = (a: { name: string; dailyNumber?: number | null }) => (a.dailyNumber ? `#${a.dailyNumber} ${a.name}` : a.name);
const num = (n: number) => n.toString().replace(".", ",");

/**
 * Supervisor-Liste (Etagenliste): je Housekeeper Fortschritt und Credits, aufklappbare Zimmerliste in Gruppen,
 * Traces aller Abteilungen, „durch Nachimport geändert", „Stand der Daten". Zimmer lassen sich über die
 * bestehende Verschieben-Funktion jederzeit manuell zuteilen. Nur die zugeteilten Etagen.
 */
export default function SupervisorList() {
  const { t } = useLocale();
  const [data, setData] = useState<Data | null>(null);
  const [open, toggle] = usePersistedSet("stayclean.supList.open");
  const [roomRef, setRoomRef] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glass = useGlassMode();

  const load = useCallback(async () => { setData(await api<Data>("/api/lists/supervisor").catch(() => null)); }, []);
  useEffect(() => { void load(); }, [load]);
  const soon = useCoalescedRefetch(load, 1500);
  useSocket({
    "app:resync": () => soon(),
    "room:update": () => soon(),
    "work:pause": () => soon(),
    "assignments:applied": () => soon(),
    "trace:update": () => soon(),
    "note:new": () => soon(),
    "note:update": () => soon(),
    "dayplan:updated": (p: { changedRooms?: string[] }) => {
      soon();
      if (p?.changedRooms?.length) { setFlash(new Set(p.changedRooms)); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setFlash(new Set()), 3500); }
    },
  });
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (!data) return null;
  const mover = (_room: SupRoom, _fromId: string | null) => (
    <Link href="/floor-plan" className="mt-1 inline-flex min-h-11 items-center text-xs font-medium text-accent-text hover:underline">{t("roster.changeInFloorPlan")}</Link>
  );
  const roomItem = (room: SupRoom, fromId: string | null) => (
    <div key={room.id}>
      <ol><RoomRowView room={{ ...room, changed: room.changed || flash.has(room.number) }} highlight={flash.has(room.number)} showDept precheck onOpen={(r) => setRoomRef(r.id)} /></ol>
      {mover(room, fromId)}
    </div>
  );
  const stand = data.dataAsOf ? hhmm(data.dataAsOf) : null;
  if (glass) return <GlassSupervisorList data={data} open={open} toggle={toggle} flash={flash} stand={stand} error={error} roomRef={roomRef} setRoomRef={setRoomRef} reload={() => { void load(); }} />;

  return (
    <section aria-labelledby="sup-list-title" className="mb-6 rounded-(--glass-radius-lg) border border-border-subtle bg-surface-card-raised p-4">
      <h3 id="sup-list-title" className="text-title-22 text-text-primary">{t("lists.supTitle")}</h3>
      <p className="mt-0.5 text-xs text-text-secondary">
        {!data.noFloors && <>{t("lists.supFloors", { list: data.floors.join(", ") })}</>}
        {stand && <> · {t("lists.stand", { time: stand })}</>} · {t("lists.live")}
      </p>
      <div className="mt-3"><RowLegend /></div>
      {data.noFloors ? (
        <p className="mt-3 rounded-(--glass-radius-sm) border border-border-subtle bg-accent-subtle-bg p-3 text-sm">{t("lists.supNoFloors")}</p>
      ) : (
        <div className="mt-3 space-y-2">
          {error && <p role="alert" className="rounded-(--glass-radius-sm) border border-status-danger-fg/40 bg-status-danger-bg px-3 py-2 text-sm text-status-danger-fg">{error}</p>}
          {data.housekeepers.map((h) => {
            const isOpen = open.has(h.id);
            const pct = h.progress.total ? Math.round((h.progress.done / h.progress.total) * 100) : 0;
            return (
              <div key={h.id} className="rounded-(--glass-radius-md) border border-border-subtle bg-surface-card-raised">
                <button type="button" aria-expanded={isOpen} onClick={() => toggle(h.id)} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-champagne text-xs font-semibold text-text-on-accent">{h.dailyNumber ?? h.name.charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{h.name}</span>
                    <span className="block text-xs text-text-secondary">{t("lists.progress", { done: h.progress.done, total: h.progress.total })} · {t("lists.credits", { done: num(h.progress.creditsDone), total: num(h.progress.credits) })}</span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-progress-track" aria-hidden><span className="block h-full rounded-full bg-champagne" style={{ width: `${pct}%` }} /></span>
                  </span>
                  <span aria-hidden className="text-text-muted">{isOpen ? "▾" : "▸"}</span>
                </button>
                {isOpen && (
                  <div className="space-y-3 border-t border-border-subtle px-3 py-3">
                    {GROUPS.map((g) => {
                      const rs = h.rooms.filter((r) => r.group === g);
                      if (!rs.length) return null;
                      return (
                        <div key={g}>
                          <h4 className="mb-1 text-[0.7rem] font-semibold uppercase tracking-wider text-text-secondary">{t(GROUP_KEY[g])} ({rs.length})</h4>
                          <div className="space-y-2">{rs.map((r) => roomItem(r, h.id))}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {data.unassigned.length > 0 && (
            <div className="rounded-(--glass-radius-md) border border-dashed border-border-subtle p-3">
              <h4 className="mb-1 text-[0.7rem] font-semibold uppercase tracking-wider text-text-secondary">{t("lists.supUnassigned")} ({data.unassigned.length})</h4>
              <div className="space-y-2">{data.unassigned.map((r) => roomItem(r, null))}</div>
            </div>
          )}
        </div>
      )}
      {roomRef && <LiveRoomModal roomRef={roomRef} onClose={() => setRoomRef(null)} onChanged={() => { void load(); }} />}
    </section>
  );
}

/**
 * Glas-Variante (D3b) der Supervisor-Liste: gleiche Daten, Gruppen und Wege (Zimmer öffnet `LiveRoomModal`,
 * Zuteilen nur über den Grundriss). Zimmer als `RoomRow`; was die Zeile nicht fasst (Prüfen, Traces, Wunsch,
 * Hinweis, Nachimport), steht als Pillen mit Text darunter.
 */
function GlassSupervisorList({ data, open, toggle, flash, stand, error, roomRef, setRoomRef, reload }: {
  data: Data; open: Set<string>; toggle: (id: string) => void; flash: Set<string>; stand: string | null; error: string | null;
  roomRef: string | null; setRoomRef: (id: string | null) => void; reload: () => void;
}) {
  const { t } = useLocale();
  const phone = useBreakpoint() === "phone";
  const row = (room: SupRoom) => {
    const pill = kindPill(room.kind);
    const markers: MarkerData[] = [];
    if (room.dnd) markers.push({ kind: "dnd", label: t("lists.dnd") });
    if ((room.defects ?? 0) > 0) markers.push({ kind: "defect", label: t("lists.rowDefects", { n: room.defects ?? 0 }) });
    if (room.vip) markers.push({ kind: "vip", label: t("lists.vip") });
    if (room.laundry) markers.push({ kind: "laundry", label: t("lists.laundry") });
    const status = uiStatusForRoom(room.status as RoomStatus, { paused: !!room.pause });
    const traces = Array.isArray(room.traces) ? room.traces : [];
    const extra: { label: string; tone: "accent" | "info" | "success" | "warning" | "danger" | "neutral" }[] = [];
    // F10: verwaist (Kraft krank/abgemeldet oder nach Schichtende) — wie in RoomRowView, vorn und mit Text
    if (room.orphaned) extra.push({ label: t(room.orphaned === "SICK" ? "orphaned.sick" : "orphaned.shiftEnd"), tone: "danger" });
    if (room.kind === "ARRIVAL") extra.push(room.status === "INSPECTED" ? { label: t("lists.arrivalReleased"), tone: "success" } : { label: t("lists.precheckArrival"), tone: "accent" });
    if (room.kind === "DEPARTURE") extra.push({ label: t("lists.precheckNoted"), tone: "neutral" });
    if (traces.length) extra.push({ label: t("lists.rowTraces", { n: traces.length }), tone: "info" });
    if (room.wish) extra.push({ label: t(`lists.wish${room.wish}` as TKey), tone: "warning" });
    if ((room.hints?.length ?? 0) > 0) extra.push({ label: t("lists.hint"), tone: "info" });
    if (room.changed || flash.has(room.number)) extra.push({ label: t("lists.changed"), tone: "accent" });
    if (phone) for (const m of markers.slice(1)) extra.push({ label: m.label, tone: "neutral" });
    // Betrieb L2: In Arbeit (Start, Laufzeit, Restzeit) · Late Check-out · Ausgecheckt · Green Option
    const wp = workProgress(room.startedAt, room.estMinutes ?? 0, clockNow());
    if (wp) extra.push(wp.overMin > 0
      ? { label: t("lists.workOver", { start: hhmm(wp.startedAt), elapsed: wp.elapsedMin, over: wp.overMin }), tone: "warning" }
      : { label: t("lists.workRunning", { start: hhmm(wp.startedAt), elapsed: wp.elapsedMin, remaining: wp.remainingMin }), tone: "info" });
    if (room.lateCheckout) extra.push({ label: t("lists.lateCheckout", { time: room.lateCheckout }), tone: "warning" });
    // F3 Teil 4 (H9): Zimmerwechsel sichtbar — altes Zimmer bis zur Freigabe, Zielzimmer für den Tag
    if (room.roomChangeTo) extra.push({ label: t("lists.roomChangeTo", { n: room.roomChangeTo }), tone: "warning" });
    if (room.roomChangeFrom) extra.push({ label: t("lists.roomChangeFrom", { n: room.roomChangeFrom }), tone: "info" });
    if (room.checkedOut && (room.kind === "SAME_DAY_TURN" || room.kind === "DEPARTURE")) extra.push({ label: t("lists.checkedOut"), tone: "success" });
    if (room.dndCard) extra.push({ label: t("lists.dndCard"), tone: "warning" });
    if (room.green) extra.push({ label: t("lists.green"), tone: "success" });
    if (room.credits > 0) extra.push({ label: t("lists.creditsN", { n: room.credits.toString().replace(".", ",") }), tone: "neutral" });
    return (
      <li key={room.id} data-room={room.number} className={cx("rounded-(--glass-radius-sm)", flash.has(room.number) && "bg-surface-selected")}>
        {phone ? (
          // Handy: kompakte Zeile (Status als Symbol mit Vorlesetext, ein Marker); weitere Marker stehen unten als Pillen
          <RoomRowCompact
            room={room.number}
            guest={room.guest ?? undefined}
            lang={room.lang ?? undefined}
            pill={pill ? { label: t(pill.labelKey), tone: pill.tone, edge: pill.edge } : undefined}
            status={{ value: status, label: t(`status.${room.status}` as TKey) }}
            marker={markers[0]}
            onClick={() => setRoomRef(room.id)}
            aria-label={t("lists.hmOpenRoom", { n: room.number })}
          />
        ) : (
          <RoomRow
            room={room.number}
            guest={room.guest ?? undefined}
            lang={room.lang ?? undefined}
            pill={pill ? { label: t(pill.labelKey), tone: pill.tone, edge: pill.edge } : undefined}
            status={{ value: status, label: t(`status.${room.status}` as TKey) }}
            markers={markers}
            onClick={() => setRoomRef(room.id)}
            aria-label={t("lists.hmOpenRoom", { n: room.number })}
          />
        )}
        {extra.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 pb-3">
            {extra.map((x) => <Pill key={x.label} tone={x.tone}>{withoutLeadingSymbol(x.label)}</Pill>)}
          </div>
        )}
      </li>
    );
  };
  return (
    <section aria-labelledby="sup-list-title" className="glass flex flex-col gap-4 rounded-(--glass-radius-lg) p-4 sm:p-6">
      <div>
        <h2 id="sup-list-title" className="text-title-22 text-text-primary">{t("lists.supTitle")}</h2>
        <p className="text-label text-text-muted">
          {!data.noFloors && <>{t("lists.supFloors", { list: data.floors.join(", ") })}</>}
          {stand && <> · {t("lists.stand", { time: stand })}</>} · {t("lists.live")}
        </p>
      </div>
      {data.noFloors ? (
        <Banner tone="info" title={t("lists.supNoFloors")} />
      ) : (
        <div className="flex flex-col gap-3">
          {error && <div role="alert"><Banner tone="warning" title={error} /></div>}
          {data.housekeepers.map((h) => {
            const isOpen = open.has(h.id);
            const progress = t("lists.progress", { done: h.progress.done, total: h.progress.total });
            return (
              <div key={h.id} className="rounded-(--glass-radius-md) bg-surface-card-raised">
                <button type="button" aria-expanded={isOpen} onClick={() => toggle(h.id)}
                  className={cx("press flex min-h-16 w-full items-center gap-4 px-4 py-3 text-start", FOCUS_RING)}>
                  <span className="bg-champagne text-body-18 flex size-10 shrink-0 items-center justify-center rounded-pill text-text-on-accent">{h.dailyNumber ?? h.name.charAt(0)}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-body-18 truncate text-text-primary">{h.name}</span>
                    <span className="text-label text-text-muted">{progress} · {t("lists.credits", { done: num(h.progress.creditsDone), total: num(h.progress.credits) })}</span>
                    <ProgressBar value={h.progress.done} max={h.progress.total} label={progress} />
                  </span>
                  <Glyph name="chevron-down" size={22} className={cx("text-text-secondary transition-transform", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="flex flex-col gap-4 border-t border-border-subtle px-2 py-3">
                    {GROUPS.map((g) => {
                      const rs = h.rooms.filter((r) => r.group === g);
                      if (!rs.length) return null;
                      return (
                        <div key={g} className="flex flex-col gap-1">
                          <SectionLabel as="h3" title={t(GROUP_KEY[g])} count={rs.length} className="px-2" />
                          <ul className="flex flex-col">{rs.map(row)}</ul>
                        </div>
                      );
                    })}
                    <Link href="/floor-plan" className={cx("text-body-16 inline-flex min-h-(--size-touch-min) items-center px-2 text-accent-text underline underline-offset-4", FOCUS_RING)}>{t("roster.changeInFloorPlan")}</Link>
                  </div>
                )}
              </div>
            );
          })}
          {data.unassigned.length > 0 && (
            <div className="flex flex-col gap-1 rounded-(--glass-radius-md) border border-dashed border-border-default p-2">
              <SectionLabel as="h3" title={t("lists.supUnassigned")} count={data.unassigned.length} className="px-2 pt-2" />
              <ul className="flex flex-col">{data.unassigned.map(row)}</ul>
              <Link href="/floor-plan" className={cx("text-body-16 inline-flex min-h-(--size-touch-min) items-center px-2 text-accent-text underline underline-offset-4", FOCUS_RING)}>{t("roster.changeInFloorPlan")}</Link>
            </div>
          )}
        </div>
      )}
      {roomRef && <LiveRoomModal roomRef={roomRef} onClose={() => setRoomRef(null)} onChanged={reload} />}
    </section>
  );
}
