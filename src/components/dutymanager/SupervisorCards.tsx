"use client";

import { useLocale } from "@/lib/i18n/LocaleContext";
import type { SupervisorCard } from "@/lib/dm/attention";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ProgressBar } from "@/components/ui/ProgressBar";

/**
 * F12 (V3-A1-11): eine Karte je Supervisor des Tages — Etagen, letzte Prüfung, offene Freigaben, Planverzug (+ Pause).
 * F12b (Simon 6): zusätzlich Fortschritt der Etagen, heute geprüft, DND/Mängel/Gastwünsche und die Housekeeperinnen dort
 * (Fortschritt, aktuelles Zimmer, Pause). Mit `onPerson` öffnet ein Name die Tagesdetails der Person (DM-Team-Seite).
 * Reine Darstellung; Daten aus `loadAttention` (DM-Team-Seite und Live-Board „Team heute“ zeigen dieselben Karten).
 */
export function SupervisorCards({ cards, pauseLabel, onPerson }: { cards: SupervisorCard[]; pauseLabel?: boolean; onPerson?: (id: string) => void }) {
  const { t, fmt } = useLocale();
  return (
    <section aria-label={t("supCards.title")} className="flex flex-col gap-3" data-testid="supervisor-cards">
      <SectionLabel as="h3" icon="users" title={t("supCards.title")} count={cards.length} />
      {cards.length === 0 ? (
        <p className="text-body-16 text-text-muted">{t("supCards.empty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((c) => (
            <li key={c.id} className="glass flex flex-col gap-2 rounded-(--glass-radius-md) px-4 py-3" data-testid="supervisor-card">
              <div className="flex items-center justify-between gap-3">
                {onPerson
                  ? <button type="button" className="tap text-body-18 min-w-0 truncate text-start text-text-primary underline-offset-4 hover:underline" onClick={() => onPerson(c.id)}>{c.name}</button>
                  : <span className="text-body-18 min-w-0 truncate text-text-primary">{c.name}</span>}
                <Pill tone={c.delay > 0 ? "warning" : "success"}>{c.delay > 0 ? t("supCards.delayRooms", { n: c.delay }) : t("supCards.onPlan")}</Pill>
              </div>
              <span className="text-label text-text-muted">{c.floors.length ? t("supCards.floors", { floors: c.floors.join(", ") }) : t("supCards.noFloors")}</span>
              {(c.toClean ?? 0) > 0 && (
                <ProgressBar value={c.cleaned} max={c.toClean} label={t("supCards.progress", { done: c.cleaned, total: c.toClean })} />
              )}
              <dl className="text-label grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="text-text-muted">{t("supCards.cleaned")}</dt>
                <dd className="text-text-primary">{t("supCards.progress", { done: c.cleaned ?? 0, total: c.toClean ?? 0 })}</dd>
                <dt className="text-text-muted">{t("supCards.inspectedToday")}</dt>
                <dd className="text-text-primary">{c.inspectedToday ?? 0}</dd>
                <dt className="text-text-muted">{t("supCards.lastInspection")}</dt>
                <dd className="text-text-primary">{c.lastInspection ? fmt.time(c.lastInspection) : t("supCards.noInspection")}</dd>
                <dt className="text-text-muted">{t("supCards.openReleases")}</dt>
                <dd className="text-text-primary">{c.openReleases}</dd>
                <dt className="text-text-muted">{t("supCards.delay")}</dt>
                <dd className="text-text-primary">{c.delay > 0 ? t("supCards.delayRooms", { n: c.delay }) : t("supCards.onPlan")}</dd>
                <dt className="text-text-muted">{t("supCards.dnd")}</dt>
                <dd className="text-text-primary">{c.dnd ?? 0}</dd>
                <dt className="text-text-muted">{t("supCards.openDefects")}</dt>
                <dd className="text-text-primary">{c.openDefects ?? 0}</dd>
                <dt className="text-text-muted">{t("supCards.openRequests")}</dt>
                <dd className="text-text-primary">{c.openRequests ?? 0}</dd>
              </dl>
              {(c.housekeepers ?? []).length > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-label text-text-muted">{t("supCards.housekeepers", { n: c.housekeepers.length })}</span>
                  <ul className="flex flex-col divide-y divide-border-subtle" data-testid="supervisor-card-hks">
                    {c.housekeepers.map((h) => (
                      <li key={h.id} className="text-label flex flex-wrap items-center gap-x-2 gap-y-1 py-1">
                        {onPerson
                          ? <button type="button" className="tap min-w-0 truncate text-start text-text-primary underline-offset-4 hover:underline" onClick={() => onPerson(h.id)}>{h.name}</button>
                          : <span className="min-w-0 truncate text-text-primary">{h.name}</span>}
                        <span className="text-text-muted">{t("supCards.progress", { done: h.done, total: h.total })}</span>
                        {h.working && <Pill tone="info">{t("supCards.working", { n: h.working })}</Pill>}
                        {h.pausedSince && <Pill tone="warning">{t("dmAttention.pauseSince", { time: fmt.time(h.pausedSince) })}</Pill>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {pauseLabel !== false && c.pausedSince && <Pill tone="warning">{t("dmAttention.pauseSince", { time: fmt.time(c.pausedSince) })}</Pill>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
