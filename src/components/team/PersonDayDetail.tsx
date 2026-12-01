"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/components/api";
import { errorText } from "@/lib/i18n/errorText";
import { useSocket } from "@/components/useSocket";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { DetailContainer } from "@/components/shell/DetailContainer";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusChip } from "@/components/ui/StatusChip";
import { SectionLabel } from "@/components/ui/SectionLabel";
import TwoTapButton from "@/components/TwoTapButton";
import LiveRoomModal from "@/components/lists/LiveRoomModal";
import { uiStatusForRoom } from "@/lib/ui/status";
import type { RoomStatus } from "@/lib/domain";
import type { PersonDay } from "@/lib/dm/personDay";
import type { TKey } from "@/lib/i18n/translations";

/**
 * F12b (Simon 4): Tagesdetails einer Person im Team-Hub des Duty Managers — Fortschritt, Zimmer (Antippen = `LiveRoomModal`,
 * dort Status/Zuteilung/Notizen), Hausmann-Aufgaben, laufende Pause (fortsetzen) und „heute abwesend“ (Housekeeper, Zwei-Tipp).
 * Zuteilen bleibt im Grundriss (`/floor-plan`). Daten nur aus `GET /api/team/person/[id]`.
 */
export default function PersonDayDetail({ userId, onClose, onChanged }: { userId: string | null; onClose: () => void; onChanged?: () => void }) {
  const { t, fmt } = useLocale();
  const [day, setDay] = useState<PersonDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (!userId) return;
    api<PersonDay>(`/api/team/person/${userId}`).then((d) => { setDay(d); setError(null); }).catch((e) => setError(errorText(e, t)));
  }, [userId, t]);
  useEffect(() => { setDay(null); load(); }, [load]);
  useSocket({ "room:update": () => load(), "assignments:applied": () => load(), "work:pause": () => load(), "trace:update": () => load(), "app:resync": () => load() });

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); load(); onChanged?.(); } catch (e) { setError(errorText(e, t)); } finally { setBusy(false); }
  };
  const resume = () => day?.pause && act(() => api("/api/work/pause", { method: "POST", body: JSON.stringify({ targetType: day.pause!.targetType, targetId: day.pause!.targetId, action: "resume" }) }));
  const setAbsent = (absent: boolean) => act(() => api(`/api/housekeepers/${userId}/absent`, { method: "POST", body: JSON.stringify({ absent }) }));
  const isHk = day?.role === "room_attendant";

  return (
    <>
      <DetailContainer open={!!userId} onClose={onClose} title={day?.name ?? t("personDay.title")}>
        <div className="flex flex-col gap-4" data-testid="person-day">
          {error && <Banner tone="warning" icon="triangle-alert" title={error} />}
          {!day && !error && <p className="text-body-16 text-text-muted">{t("common.loading")}</p>}
          {day && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="neutral">{t(`role.${day.role}` as TKey)}</Pill>
                <span className="text-label text-text-muted">{day.floors.length ? t("dayTeam.floors", { floors: day.floors.join(", ") }) : t("dayTeam.noFloor")}</span>
                {day.absent && <Pill tone="warning">{t("personDay.absent")}</Pill>}
              </div>
              {day.total > 0 && <ProgressBar value={day.done} max={day.total} label={t("supCards.progress", { done: day.done, total: day.total })} />}
              <span className="text-label text-text-muted">{t("supCards.progress", { done: day.done, total: day.total })}</span>

              {day.pause && (
                <div className="flex flex-col gap-2 rounded-(--glass-radius-md) border border-border-subtle p-3">
                  <span className="text-body-16 text-text-primary">
                    {t("dmAttention.pauseSince", { time: fmt.time(day.pause.since) })}{day.pause.roomNumber ? ` · ${t("personDay.room", { n: day.pause.roomNumber })}` : ""}
                  </span>
                  {day.pause.reason && <span className="text-label text-text-muted">{t(`work.reason${day.pause.reason}` as TKey)}</span>}
                  <Button variant="secondary" icon="play" disabled={busy} onClick={() => void resume()}>{t("personDay.resume")}</Button>
                </div>
              )}

              {day.rooms.length > 0 && (
                <section className="flex flex-col gap-2">
                  <SectionLabel as="h3" icon="bed-single" title={t("personDay.rooms")} count={day.rooms.length} />
                  <ul className="flex flex-col divide-y divide-border-subtle">
                    {day.rooms.map((r) => (
                      <li key={r.id}>
                        <button type="button" className="tap flex w-full items-center justify-between gap-3 py-2 text-start" onClick={() => setRoom(r.id)}>
                          <span className="text-body-16 text-text-primary">{t("personDay.room", { n: r.number })}</span>
                          <StatusChip status={uiStatusForRoom(r.status as RoomStatus, { paused: r.paused })} label={t(`status.${r.status}` as TKey)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {day.tasks.length > 0 && (
                <section className="flex flex-col gap-2">
                  <SectionLabel as="h3" icon="wrench" title={t("personDay.tasks")} count={day.tasks.length} />
                  <ul className="flex flex-col divide-y divide-border-subtle">
                    {day.tasks.map((k) => (
                      <li key={k.id}>
                        <button type="button" className="tap flex w-full items-center justify-between gap-3 py-2 text-start" onClick={() => setRoom(k.roomNumber)}>
                          <span className="text-body-16 text-text-primary">{t("personDay.room", { n: k.roomNumber })} · {k.code}</span>
                          <Pill tone={k.done ? "success" : "neutral"}>{k.done ? t("personDay.done") : t("personDay.open")}</Pill>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {day.total === 0 && <p className="text-body-16 text-text-muted">{t("personDay.empty")}</p>}

              <div className="flex flex-col gap-2 border-t border-border-subtle pt-3">
                <Link href="/floor-plan" className="tap text-body-16 inline-flex items-center text-accent-text underline-offset-4 hover:underline">{t("personDay.assign")}</Link>
                {isHk && (
                  <TwoTapButton disabled={busy} onConfirm={() => setAbsent(!day.absent)}>
                    {day.absent ? t("personDay.markPresent") : t("personDay.markAbsent")}
                  </TwoTapButton>
                )}
              </div>
            </>
          )}
        </div>
      </DetailContainer>
      {room && <LiveRoomModal roomRef={room} onClose={() => setRoom(null)} onChanged={() => { load(); onChanged?.(); }} />}
    </>
  );
}
