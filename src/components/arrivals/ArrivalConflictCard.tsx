"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { useSocket } from "@/components/useSocket";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { errorText } from "@/lib/i18n/errorText";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";

interface Conflict { roomId: string; number: string; field: "eta" | "vip"; opera: string | boolean | null; manual: string | boolean | null }

/**
 * F11 (Simon 30.11.): Opera-Nachimport meldet eine andere ETA/VIP als der Handwert → das System fragt ausdrücklich, welcher
 * Wert gilt. Daten/Entscheidung nur über `GET/POST /api/arrivals/conflicts` (`src/lib/arrivals/manualValues.ts`).
 */
export default function ArrivalConflictCard() {
  const { t } = useLocale();
  const [rows, setRows] = useState<Conflict[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    api<{ conflicts?: Conflict[] }>("/api/arrivals/conflicts").then((d) => setRows(Array.isArray(d?.conflicts) ? d.conflicts : [])).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocket({ "app:resync": () => load(), "arrival:update": () => load(), "dayplan:updated": () => load() });
  if (!rows.length) return null;

  const show = (c: Conflict, v: Conflict["opera"]) => (c.field === "vip" ? (v ? t("arrivalValue.vipYes") : t("arrivalValue.vipNo")) : (v as string | null) ?? "—");
  const decide = async (c: Conflict, choice: "opera" | "manual") => {
    const id = `${c.roomId}:${c.field}`;
    setBusy(id); setError(null);
    try {
      await api("/api/arrivals/conflicts", { body: { roomId: c.roomId, field: c.field, choice } });
      setRows((prev) => prev.filter((x) => `${x.roomId}:${x.field}` !== id));
    } catch (e) { setError(errorText(e, t)); } finally { setBusy(null); }
  };

  return (
    <GlassCard as="section" warm aria-label={t("arrivalValue.title")}>
      <div className="flex flex-col gap-4" data-testid="arrival-conflicts">
        <div>
          <h2 className="text-section">{t("arrivalValue.title")}</h2>
          <p className="text-body-16 text-text-muted">{t("arrivalValue.hint")}</p>
        </div>
        {rows.map((c) => {
          const id = `${c.roomId}:${c.field}`;
          return (
            <div key={id} className="flex flex-col gap-2 border-t border-border-subtle pt-3">
              <p className="text-body-18">
                {t("arrivalValue.question", { n: c.number, field: c.field === "eta" ? "ETA" : "VIP" })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" disabled={busy === id} onClick={() => void decide(c, "opera")} data-testid={`conflict-opera-${id}`}>
                  {t("arrivalValue.useOpera", { value: show(c, c.opera) })}
                </Button>
                <Button variant="secondary" disabled={busy === id} onClick={() => void decide(c, "manual")} data-testid={`conflict-manual-${id}`}>
                  {t("arrivalValue.keepManual", { value: show(c, c.manual) })}
                </Button>
              </div>
            </div>
          );
        })}
        {error && <p role="alert" className="text-body-16 text-status-danger-fg">{error}</p>}
      </div>
    </GlassCard>
  );
}
