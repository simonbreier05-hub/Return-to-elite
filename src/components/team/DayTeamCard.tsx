"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { useSocket } from "@/components/useSocket";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { GlassCard } from "@/components/ui/GlassCard";
import { Pill } from "@/components/ui/Pill";
import { Banner } from "@/components/ui/Banner";
import type { DayTeamView } from "@/lib/planung/teamData";
import AddHkForToday from "./AddHkForToday";

/**
 * F11 (V3-A1-10/12): „Team heute“ für den Duty Manager — alle für heute Gewählten (auch Teilzeit/Azubi) mit Rolle, Etage,
 * Schichtende; Hinweis „im Dienst ohne Etage“; nicht gewählte (freie) Personen erscheinen nicht. Daten nur aus
 * `GET /api/planung/team/today` (`getDayTeamView`), keine eigene Zählung.
 */
/** F12b (Simon 4): mit `onPerson` ist jeder Name antippbar und öffnet die Tagesdetails der Person (DM-Team-Hub). */
export default function DayTeamCard({ pauses, onPerson, reloadToken }: { pauses?: { userId: string; since: string }[]; onPerson?: (id: string) => void; reloadToken?: number } = {}) {
  const { t, fmt } = useLocale();
  // F12 (V3-A1-08): laufende Pause je Person („Pause seit 12:04“), Daten aus `/api/dm/attention`.
  const pausedSince = new Map((pauses ?? []).map((p) => [p.userId, p.since]));
  const [view, setView] = useState<DayTeamView | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    api<DayTeamView>("/api/planung/team/today").then((v) => { setView(v); setFailed(false); }).catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load, reloadToken]);
  useSocket({ "assignments:applied": () => load(), "app:resync": () => load(), "user:floors": () => load() });

  if (failed && !view) return null;
  const people = view?.people ?? [];
  const noFloor = people.filter((p) => p.floors.length === 0);
  return (
    <GlassCard as="section" aria-labelledby="dm-team-title" className="flex flex-col gap-4" >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="dm-team-title" className="text-title-22 text-text-primary">{t("dayTeam.title")}</h2>
        <span className="text-label text-accent-text">{people.length}</span>
      </div>
      {noFloor.length > 0 && <Banner tone="warning" icon="triangle-alert" title={t("dayTeam.noFloorHint", { n: noFloor.length })} detail={noFloor.map((p) => p.name).join(", ")} />}
      {view && people.length === 0 && <p className="text-body-16 text-text-muted">{t("dayTeam.empty")}</p>}
      <ul className="flex flex-col divide-y divide-border-subtle" data-testid="day-team-list">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            {onPerson
              ? <button type="button" className="tap text-body-16 text-start text-text-primary underline-offset-4 hover:underline" onClick={() => onPerson(p.id)}>{p.name}</button>
              : <span className="text-body-16 text-text-primary">{p.name}</span>}
            <Pill tone={p.role === "SUP" ? "accent" : "neutral"}>{t(`dayTeam.role${p.role}`)}</Pill>
            {p.kind && <span className="text-label text-text-muted">{t(`planungTool.type${p.kind}` as "planungTool.typeVOLLZEIT")}</span>}
            <span className="text-label text-text-muted">{p.floors.length ? t("dayTeam.floors", { floors: p.floors.join(", ") }) : t("dayTeam.noFloor")}</span>
            {p.rooms !== undefined && p.rooms > 0 && <span className="text-label text-text-muted">{t("dayTeam.rooms", { n: p.rooms })}</span>}
            {p.shiftEnd && <span className="text-label text-text-muted">{t("dayTeam.until", { time: p.shiftEnd })}</span>}
            {pausedSince.has(p.id) && <Pill tone="warning">{t("dmAttention.pauseSince", { time: fmt.time(pausedSince.get(p.id)!) })}</Pill>}
          </li>
        ))}
      </ul>
      {view && <AddHkForToday candidates={view.candidates} onAdded={load} />}
    </GlassCard>
  );
}
