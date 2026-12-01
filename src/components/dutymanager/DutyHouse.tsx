"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { DayNumbers } from "@/lib/dayplan/dayNumbers";
import { floorProgress } from "@/lib/ui/dutyHouse";
import type { TKey } from "@/lib/i18n/translations";
import { Banner, GlassCard, Pill, ProgressBar } from "@/components/ui";
import { cx, FOCUS_RING, Glyph } from "@/components/ui/primitives";
import { useBreakpoint } from "@/components/shell/useBreakpoint";

export interface DutyHouseProps {
  numbers: DayNumbers | null;
  /** Board-Zimmer (nur Etage + Status werden gebraucht) — für den Etagenfortschritt. */
  rooms: { floor: number; status: string }[];
  /** Etagen ohne Supervisor — Hinweis statt eigener Kachel (F12b). */
  unassignedFloors: number;
  /** Planstatus laut `/api/import/status` (`plan`); `null` = nicht geladen, dann steht keine Aussage da. */
  plan: { confirmed: boolean; listsChanged: boolean } | null;
  /** Hinweise ganz oben (Tagesplan fehlt, Fehler). */
  notices?: ReactNode;
  /** F12: „Braucht Aufmerksamkeit“ — direkt unter den Hinweisen, vor allem anderen. */
  attention?: ReactNode;
  /** F12b (Simon 7): „Heute auf einen Blick“ wie in der Supervisor-Übersicht (4 Kennzahlen + `SupervisorGlance`). */
  glance?: ReactNode;
}

/**
 * Duty Manager „Haus“ im Design „Glas & Premium“: Hinweise, „Braucht Aufmerksamkeit“, Planstatus + Tagesplanung,
 * „Heute auf einen Blick“ (seit F12b dieselbe Ansicht wie die Supervisor-Übersicht, kommt als `glance`) und Fortschritt je
 * Etage. Die große „Belegt“-Karte ist weg (F12b, Simon 7) — Belegung steht in den Tageszahlen von „Heute auf einen Blick“.
 * Reine Darstellung — alle Zahlen kommen fertig von `app/duty-manager/view.tsx`.
 */
export function DutyHouse({ numbers, rooms, unassignedFloors, plan, notices, attention, glance }: DutyHouseProps) {
  const { t, fmt } = useLocale();
  const bp = useBreakpoint() ?? "tablet";
  const phone = bp === "phone";
  const floors = floorProgress(rooms);

  return (
    <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
      {notices}
      {attention}

      <GlassCard as="section" aria-label={t("dmHub.planTitle")} className={cx("flex gap-3", phone ? "flex-col" : "flex-wrap items-center justify-between")} data-testid="dm-plan">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-label text-text-muted">{t("dmHub.planTitle")}</span>
          {plan
            ? <>
                <Pill tone={plan.confirmed ? "success" : "warning"}>{plan.confirmed ? t("dmHub.planConfirmed") : t("dmHub.planOpen")}</Pill>
                {plan.listsChanged && <Pill tone="info">{t("planungTool.planChanged")}</Pill>}
              </>
            : <span className="text-label text-text-muted">—</span>}
        </div>
        <Link href="/planung" className={cx("press text-body-18 inline-flex min-h-(--size-button-height) items-center justify-center gap-3 rounded-(--glass-radius-md) border border-border-accent bg-champagne px-8 py-3 text-text-on-accent", FOCUS_RING, phone && "w-full")}>
          <Glyph name="calendar-days" size={24} />
          <span>{t("dutyManager.planningLink")}</span>
        </Link>
      </GlassCard>

      <section aria-label={t("dutyManager.dashboardTitle")} className="flex flex-col gap-3" data-testid="dm-glance">
        {glance}
        {unassignedFloors > 0 && <Banner tone="warning" icon="triangle-alert" title={t("dmHub.unassignedFloorsHint", { n: unassignedFloors })} />}
        {numbers && numbers.notCleaned.total > 0 && (
          <Banner tone="info" icon="info" title={t("dayNumbers.notCleaned", { n: numbers.notCleaned.total, reasons: reasonsText(numbers, t) })} />
        )}
        {numbers && numbers.outsideTeam > 0 && <Banner tone="warning" title={t("dayNumbers.outsideTeam", { n: numbers.outsideTeam })} />}
      </section>

      <GlassCard as="section" aria-labelledby="dm-floors-title" className="flex flex-col gap-4">
        <h2 id="dm-floors-title" className="text-title-22 text-text-primary">{t("dmHub.floorsTitle")}</h2>
        <ul className="flex flex-col gap-4">
          {floors.map((f) => (
            <li key={f.floor} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body-18 text-text-primary">{t("glance.floorShort", { n: f.floor })}</span>
                <span className="text-label text-text-muted">
                  {f.rooms === 0 ? t("dmHub.noFloorRooms") : `${t("supHub.progress", { done: f.done, total: f.total })} · ${t("hkHub.percent", { n: fmt.number(f.percent) })}`}
                </span>
              </div>
              <ProgressBar value={f.done} max={f.total} label={`${t("glance.floorShort", { n: f.floor })}: ${t("supHub.progress", { done: f.done, total: f.total })}`} />
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}

function reasonsText(n: DayNumbers, t: (k: TKey, v?: Record<string, string | number>) => string): string {
  return [
    n.notCleaned.byReason.outOfOrder && t("dayNumbers.reasonOutOfOrder", { n: n.notCleaned.byReason.outOfOrder }),
    n.notCleaned.byReason.outOfService && t("dayNumbers.reasonOutOfService", { n: n.notCleaned.byReason.outOfService }),
    n.notCleaned.byReason.optOut && t("dayNumbers.reasonOptOut", { n: n.notCleaned.byReason.optOut }),
  ].filter(Boolean).join(", ");
}
