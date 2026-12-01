"use client";

import { useState } from "react";
import { api } from "@/components/api";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { errorText } from "@/lib/i18n/errorText";
import { Button } from "@/components/ui/Button";
import { GlassSelect } from "@/components/supervisor/SupervisorParts";

export interface HkCandidate { id: string; name: string; inactive: boolean; absent: boolean }

/**
 * F11 (V3-A1-10): „Kraft für heute hinzufügen“ — Auswahl aus ALLEN Zimmermädchen (auch nicht aktive/heute abgemeldete),
 * speichert über `POST /api/planung/team/today` (Supervisor/DM). Eine Komponente für DM-Karte und Planungs-Team-Schritt.
 */
export default function AddHkForToday({ candidates, onAdded }: { candidates: HkCandidate[]; onAdded: () => void }) {
  const { t } = useLocale();
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (candidates.length === 0) return null;

  const add = async () => {
    const who = candidates.find((c) => c.id === pick);
    if (!who) return;
    setBusy(true); setMsg(null);
    try {
      await api("/api/planung/team/today", { body: { hkId: who.id } });
      setMsg({ ok: true, text: t("dayTeam.added", { name: who.name }) });
      setPick("");
      onAdded();
    } catch (e) {
      setMsg({ ok: false, text: errorText(e, t) });
    } finally { setBusy(false); }
  };

  const label = (c: HkCandidate) => [c.name, c.inactive ? t("dayTeam.inactive") : null, c.absent ? t("dayTeam.absent") : null].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-2" data-testid="add-hk-today">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <GlassSelect label={t("dayTeam.addLabel")} value={pick} onChange={setPick}
            options={[{ value: "", label: t("dayTeam.addPick") }, ...candidates.map((c) => ({ value: c.id, label: label(c) }))]} />
        </div>
        <Button variant="secondary" icon="user" onClick={() => void add()} disabled={!pick || busy}>{t("dayTeam.addBtn")}</Button>
      </div>
      <p className="text-label text-text-muted">{t("dayTeam.addHint")}</p>
      {msg && <p role="status" className={msg.ok ? "text-body-16 text-status-success-fg" : "text-body-16 text-status-danger-fg"}>{msg.text}</p>}
    </div>
  );
}
