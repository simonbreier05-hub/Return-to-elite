import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { now as clockNow } from "@/lib/clock";
import { berlinDate } from "@/lib/dayplan/time";
import { loadPersonDay } from "@/lib/dm/personDay";

export const dynamic = "force-dynamic";

/** F12b (Simon 4): Tagesdetails einer Person (Zimmer, Aufgaben, Pause) — nur Duty Manager (`requireRole([])`). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([]);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const day = await loadPersonDay(id, berlinDate(clockNow()));
  if (!day) return NextResponse.json({ error: "Unbekannte Person.", code: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json(day, { headers: { "Cache-Control": "no-store" } });
}
