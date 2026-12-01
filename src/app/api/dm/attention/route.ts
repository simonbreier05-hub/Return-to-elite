import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { now as clockNow } from "@/lib/clock";
import { loadAttention } from "@/lib/dm/attentionData";

export const dynamic = "force-dynamic";

/**
 * F12 „DM-Lagebild“: „Braucht Aufmerksamkeit“, offene Gastwünsche, DND (wer/seit), Pausen je Person, Supervisor-Karten.
 * Nur Duty Manager (`requireRole([])` lässt nur ihn durch). Keine Gastnamen in der Antwort.
 */
export async function GET() {
  const auth = await requireRole([]);
  if (!auth.ok) return auth.response;
  return NextResponse.json(await loadAttention(clockNow()), { headers: { "Cache-Control": "no-store" } });
}
