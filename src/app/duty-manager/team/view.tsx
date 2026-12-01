"use client";

import DayTeamCard from "@/components/team/DayTeamCard";
import { SupervisorCards } from "@/components/dutymanager/SupervisorCards";
import { useDmAttention } from "@/components/dutymanager/useDmAttention";
import { Banner } from "@/components/ui/Banner";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { SupervisorCard } from "@/lib/dm/attention";

/** Supervisor-Karten + Tagesteam mit Pausen; live über dieselben Ereignisse wie das Lagebild (`useDmAttention`). */
export default function DutyManagerTeamView() {
  const { t } = useLocale();
  const team = useDmAttention<{ supervisors: SupervisorCard[]; pauses: { userId: string; since: string }[] }>("/api/team/supervisors");
  return (
    <div className="animate-rise flex flex-col gap-4 sm:gap-6">
      {team.failed && !team.data && <Banner tone="warning" title={t("dmAttention.loadFailed")} />}
      {team.data && (
        <GlassCard className="flex flex-col gap-4">
          <SupervisorCards cards={team.data.supervisors} />
        </GlassCard>
      )}
      <div id="dm-day-team" className="scroll-mt-24">
        <DayTeamCard pauses={team.data?.pauses} />
      </div>
    </div>
  );
}
