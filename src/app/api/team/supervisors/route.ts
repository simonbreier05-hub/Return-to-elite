import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { now as clockNow } from "@/lib/clock";
import { loadAttention } from "@/lib/dm/attentionData";

export const dynamic = "force-dynamic";

/** F12 (V3-A1-11): Supervisor-Karten für „Team heute“ im Live-Board (Supervisor + DM) — nur Etagen/Zeiten/Zähler, keine Gastdaten. */
export async function GET() {
  const auth = await requireRole(["supervisor"]);
  if (!auth.ok) return auth.response;
  const { supervisors, pauses, pauseTargetMinutes } = await loadAttention(clockNow());
  return NextResponse.json({ supervisors, pauses, pauseTargetMinutes }, { headers: { "Cache-Control": "no-store" } });
}
