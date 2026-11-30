"use client";

import { useState } from "react";
import { api } from "@/components/api";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { errorText } from "@/lib/i18n/errorText";
import { Button } from "@/components/ui/Button";

/** F11 (V3-A1-10): Supervisor bittet den Duty Manager um mehr Personal — `POST /api/notifications`, Zahlen rechnet der Server. */
export default function StaffingRequestButton() {
  const { t } = useLocale();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    setState("sending"); setError(null);
    try { await api("/api/notifications", { body: {} }); setState("sent"); }
    catch (e) { setError(errorText(e, t)); setState("idle"); }
  };
  return (
    <div className="flex flex-col gap-1">
      <Button variant="secondary" icon="users" onClick={() => void send()} disabled={state !== "idle"} data-testid="staffing-request">
        {state === "sending" ? t("planning.staffingRequestSending") : t("planning.staffingRequestStaff")}
      </Button>
      {state === "sent" && <p role="status" className="text-body-16 text-status-success-fg">{t("planning.staffingRequestSent")}</p>}
      {error && <p role="alert" className="text-body-16 text-status-danger-fg">{error}</p>}
    </div>
  );
}
