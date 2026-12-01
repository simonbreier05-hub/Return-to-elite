"use client";

import { useLocale } from "@/lib/i18n/LocaleContext";
import type { SupervisorCard } from "@/lib/dm/attention";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";

/**
 * F12 (V3-A1-11): eine Karte je Supervisor des Tages — Etagen, letzte Prüfung, offene Freigaben, Planverzug (+ Pause).
 * Reine Darstellung; Daten aus `loadAttention` (DM-Startseite und Live-Board „Team heute“ zeigen dieselben Karten).
 */
export function SupervisorCards({ cards, pauseLabel }: { cards: SupervisorCard[]; pauseLabel?: boolean }) {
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
                <span className="text-body-18 min-w-0 truncate text-text-primary">{c.name}</span>
                <Pill tone={c.delay > 0 ? "warning" : "success"}>{c.delay > 0 ? t("supCards.delayRooms", { n: c.delay }) : t("supCards.onPlan")}</Pill>
              </div>
              <span className="text-label text-text-muted">{c.floors.length ? t("supCards.floors", { floors: c.floors.join(", ") }) : t("supCards.noFloors")}</span>
              <dl className="text-label grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="text-text-muted">{t("supCards.lastInspection")}</dt>
                <dd className="text-text-primary">{c.lastInspection ? fmt.time(c.lastInspection) : t("supCards.noInspection")}</dd>
                <dt className="text-text-muted">{t("supCards.openReleases")}</dt>
                <dd className="text-text-primary">{c.openReleases}</dd>
                <dt className="text-text-muted">{t("supCards.delay")}</dt>
                <dd className="text-text-primary">{c.delay > 0 ? t("supCards.delayRooms", { n: c.delay }) : t("supCards.onPlan")}</dd>
              </dl>
              {pauseLabel !== false && c.pausedSince && <Pill tone="warning">{t("dmAttention.pauseSince", { time: fmt.time(c.pausedSince) })}</Pill>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
