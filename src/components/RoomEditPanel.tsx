"use client";
import { ArrivalEditLink } from "@/components/room/ArrivalEditLink";

import { guestStillInText } from "@/lib/ui/guestPresence";
import TwoTapButton from "@/components/TwoTapButton";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { TKey } from "@/lib/i18n/translations";
import type { RoomDetail } from "@/lib/rooms/roomDetail";
import { STATUS_STYLES } from "@/components/status";
import { useGlassMode } from "@/components/shell/GlassMode";
import { RoomEditGlass } from "@/components/room/RoomEditGlass";
import { ACTION_LABEL, DEPTS, useRoomEdit } from "@/components/room/useRoomEdit";

const field = "min-h-11 w-full rounded-(--glass-radius-sm) border border-border-subtle bg-surface-card-raised px-3 text-sm  ";
const h4 = "mb-1 text-sm font-semibold uppercase tracking-wider text-text-muted";

/**
 * Bearbeiten im gemeinsamen Zimmer-Detail-Modal (Duty Manager/Supervisor): Status (nur sinnvolle Übergänge), Zuteilung,
 * Bitte-nicht-stören, Traces (hinzufügen/ändern/erledigen), Notizen ändern, Zimmer-Logbuch.
 * Jede Änderung wird erst mit dem zweiten Tipp (TwoTapButton) gespeichert; danach lädt `onChanged` das Zimmer neu,
 * der Server meldet die Betroffenen live und schreibt das Logbuch.
 */
export default function RoomEditPanel({ room, onChanged }: { room: RoomDetail; onChanged: () => void | Promise<void> }) {
  // Glas-Seiten (D7): gleiche Logik (`useRoomEdit`), gleiche API-Wege, nur Glas-Darstellung. Ohne Provider bleibt die helle Fassung.
  const glass = useGlassMode();
  return glass ? <RoomEditGlass room={room} onChanged={onChanged} /> : <RoomEditLight room={room} onChanged={onChanged} />;
}

function RoomEditLight({ room, onChanged }: { room: RoomDetail; onChanged: () => void | Promise<void> }) {
  const { t, fmt } = useLocale();
  const { msg, ooo, setOoo, oooReason, setOooReason, occupiedPrompt, setOccupiedPrompt, guestPrompt, setGuestPrompt, assignTo, setAssignTo, newText, setNewText, newDept, setNewDept, editing, setEditing, startedPrompt, setStartedPrompt,
    setStatus, setDnd, assign, traceDone, addTrace, saveEdit, guestDnd, clearGuestDnd, isDnd, canCheckOut, checkOut } = useRoomEdit(room, onChanged);
  const editRow = (kind: "trace" | "note", id: string) => editing && editing.kind === kind && editing.id === id && (
    <div className="mt-1 flex flex-col gap-2 sm:flex-row">
      <input className={field} value={editing.text} maxLength={kind === "trace" ? 300 : 1000} onChange={(e) => setEditing({ ...editing, text: e.target.value })} aria-label={t(kind === "trace" ? "roomEdit.traceText" : "roomEdit.noteEdit")} />
      <TwoTapButton onConfirm={saveEdit} disabled={!editing.text.trim()}>{t("roomEdit.save")}</TwoTapButton>
      <button type="button" className="min-h-11 rounded-(--glass-radius-sm) px-3 text-sm underline" onClick={() => setEditing(null)}>{t("roomEdit.cancel")}</button>
    </div>
  );

  return (
    <div className="mt-4 space-y-5 rounded-(--glass-radius-md) border border-border-subtle bg-surface-card-raised p-3" data-testid="room-edit">
      <p className="text-xs text-text-secondary">{t("roomEdit.viewOnly")}</p>
      <ArrivalEditLink room={room} />
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm font-medium ${msg.ok ? "text-status-success-fg" : "text-status-danger-fg"}`}>{msg.text}</p>}

      <section>
        <h4 className={h4}>{t("roomEdit.status")}</h4>
        <p className="mb-1 text-xs text-text-muted">{t("roomEdit.statusHint")}</p>
        <div className="flex flex-wrap gap-2">
          {room.allowedStatuses.map((s) => {
            const style = STATUS_STYLES[s];
            return s === "OUT_OF_ORDER" ? null : (
              <TwoTapButton key={s} onConfirm={() => setStatus(s)}><span className={`me-1 inline-block h-2.5 w-2.5 rounded-full border ${style.chip}`} aria-hidden />{t("roomEdit.statusSet", { status: t(`status.${s}` as TKey) })}</TwoTapButton>
            );
          })}
        </div>
        {room.allowedStatuses.includes("OUT_OF_ORDER") && (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="text-sm" htmlFor="ooo-reason">{t("blocked.reason")}</label>
            <input id="ooo-reason" className={`${field} sm:w-auto`} maxLength={200} value={oooReason} onChange={(e) => setOooReason(e.target.value)} />
            <label className="text-sm" htmlFor="ooo-until">{t("roomEdit.oooUntil")}</label>
            <input id="ooo-until" type="datetime-local" className={`${field} sm:w-auto`} value={ooo} onChange={(e) => setOoo(e.target.value)} />
            <TwoTapButton disabled={!ooo || !oooReason.trim()} onConfirm={() => setStatus("OUT_OF_ORDER")}>{t("roomEdit.statusSet", { status: t("status.OUT_OF_ORDER") })}</TwoTapButton>
          </div>
        )}
        {guestPrompt && (
          <div role="alert" className="mt-2 flex flex-col gap-2 rounded-(--glass-radius-sm) bg-champagne-soft/30 p-2 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm">{guestStillInText(t, room.number, guestPrompt.lateCheckout)}</p>
            <TwoTapButton onConfirm={() => setStatus(guestPrompt.status, false, true)}>{t("roomEdit.save")}</TwoTapButton>
            <button type="button" className="min-h-11 px-2 text-sm underline" onClick={() => setGuestPrompt(null)}>{t("roomEdit.cancel")}</button>
          </div>
        )}
        {occupiedPrompt && (
          <div role="alert" className="mt-2 flex flex-col gap-2 rounded-(--glass-radius-sm) bg-champagne-soft/30 p-2 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm">{t("blocked.confirmOccupied")}</p>
            <TwoTapButton onConfirm={() => setStatus("OUT_OF_ORDER", true)}>{t("blocked.confirmBlock")}</TwoTapButton>
            <button type="button" className="min-h-11 px-2 text-sm underline" onClick={() => setOccupiedPrompt(null)}>{t("roomEdit.cancel")}</button>
          </div>
        )}
      </section>

      <section>
        <h4 className={h4}>{t("roomEdit.dnd")}</h4>
        {isDnd
          ? <TwoTapButton onConfirm={() => setDnd(false)}>{t("roomEdit.dndClear")}</TwoTapButton>
          : <TwoTapButton disabled={!room.canBlock} onConfirm={() => setDnd(true)}>{t("roomEdit.dndSet")}</TwoTapButton>}
        {guestDnd && <div className="mt-2"><TwoTapButton onConfirm={clearGuestDnd}>{t("roomEdit.guestDndClear")}</TwoTapButton></div>}
        {canCheckOut && <div className="mt-2"><TwoTapButton onConfirm={checkOut}>{t("roomEdit.checkedOut")}</TwoTapButton></div>}
      </section>

      <section>
        <h4 className={h4}>{t("roomEdit.assignment")}</h4>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select className={field} value={assignTo} onChange={(e) => { setAssignTo(e.target.value); setStartedPrompt(null); }} aria-label={t("roomEdit.assignment")}>
            <option value="">{t("roomEdit.assignPick")}</option>
            {room.attendants.map((a) => <option key={a.id} value={a.id}>{a.dailyNumber ? `#${a.dailyNumber} ` : ""}{a.name}</option>)}
          </select>
          <TwoTapButton disabled={!assignTo} onConfirm={() => assign(assignTo)}>{t("roomEdit.save")}</TwoTapButton>
          {room.assignedTo && <TwoTapButton onConfirm={() => assign(null)}>{t("roomEdit.assignNone")}</TwoTapButton>}
        </div>
        {startedPrompt !== null && (
          <p role="alert" className="mt-2 text-sm">{t("roomEdit.assignStarted")}{" "}
            <TwoTapButton onConfirm={() => assign(startedPrompt || null, true)}>{t("roomEdit.save")}</TwoTapButton>
          </p>
        )}
      </section>

      <section>
        <h4 className={h4}>{t("roomEdit.traces")}</h4>
        {room.traces.length === 0 ? <p className="text-sm text-text-muted">{t("roomEdit.noTraces")}</p> : (
          <ul className="space-y-2">
            {room.traces.map((x) => (
              <li key={x.id} className="rounded-(--glass-radius-sm) bg-surface-progress-track p-2 text-sm">
                <div className={`break-words ${x.status === "DONE" ? "text-text-muted line-through" : ""}`}><span className="me-1 text-xs font-semibold">{t(`lists.dept${x.dept}` as TKey)}:</span>{x.text}</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  <TwoTapButton onConfirm={() => traceDone(x.id, x.status !== "DONE")}>{x.status === "DONE" ? t("roomEdit.traceReopen") : t("roomEdit.traceDone")}</TwoTapButton>
                  <button type="button" className="min-h-11 rounded-(--glass-radius-sm) border border-border-subtle bg-surface-card-raised px-3 text-sm" onClick={() => setEditing({ kind: "trace", id: x.id, text: x.text })}>{t("roomEdit.traceEdit")}</button>
                </div>
                {editRow("trace", x.id)}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input className={field} value={newText} maxLength={300} placeholder={t("roomEdit.traceText")} aria-label={t("roomEdit.traceText")} onChange={(e) => setNewText(e.target.value)} />
          <select className={`${field} sm:w-auto`} value={newDept} onChange={(e) => setNewDept(e.target.value as (typeof DEPTS)[number])} aria-label={t("lists.supOtherDepts")}>
            {DEPTS.map((d) => <option key={d} value={d}>{t(`lists.dept${d}` as TKey)}</option>)}
          </select>
          <TwoTapButton disabled={!newText.trim()} onConfirm={addTrace}>{t("roomEdit.traceAdd")}</TwoTapButton>
        </div>
      </section>

      {room.notes.length > 0 && (
        <section>
          <h4 className={h4}>{t("roomEdit.notesEdit")}</h4>
          <ul className="space-y-2">
            {room.notes.map((n) => (
              <li key={n.id} className="rounded-(--glass-radius-sm) bg-surface-progress-track p-2 text-sm">
                <div className="break-words">{n.body} <span className="text-xs text-text-muted">· {n.author.name}</span></div>
                <button type="button" className="mt-1 min-h-11 rounded-(--glass-radius-sm) border border-border-subtle bg-surface-card-raised px-3 text-sm" onClick={() => setEditing({ kind: "note", id: n.id, text: n.body })}>{t("roomEdit.noteEdit")}</button>
                {editRow("note", n.id)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h4 className={h4}>{t("roomEdit.logbook")}</h4>
        {room.logbook.length === 0 ? <p className="text-sm text-text-muted">{t("roomEdit.logbookEmpty")}</p> : (
          <ul className="space-y-0.5 text-xs text-text-secondary">
            {room.logbook.map((l) => (
              <li key={l.id}>{fmt.time(l.at)} · {ACTION_LABEL[l.action] ? t(ACTION_LABEL[l.action]) : l.action}{l.from && l.to ? ` ${l.from} → ${l.to}` : ""}{l.by ? ` · ${l.by}` : ""}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
