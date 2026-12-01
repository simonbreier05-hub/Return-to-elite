import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { berlinToday } from "@/lib/import/businessDay";
import { ConflictError, openConflicts, resolveConflict } from "@/lib/arrivals/manualValues";

/**
 * F11: offene Fragen „Opera meldet etwas anderes als der Handwert — welcher Wert gilt?“ (ETA/VIP der Anreisen, Betriebstag).
 * Front Office und Duty Manager (gleiche Rechte wie PATCH /api/arrivals/[id]); Antwort nur Zimmer + Feld + Werte, keine Gastdaten.
 */
export async function GET() {
  const auth = await requireRole(["front_office"]);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ conflicts: await openConflicts(berlinToday()) });
}

const Body = z.object({ roomId: z.string().min(1), field: z.enum(["eta", "vip"]), choice: z.enum(["opera", "manual"]) });

export async function POST(req: NextRequest) {
  const auth = await requireRole(["front_office"]);
  if (!auth.ok) return auth.response;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ungültige Eingabe.", code: "INVALID_INPUT" }, { status: 400 });
  try {
    const r = await resolveConflict(berlinToday(), parsed.data.roomId, parsed.data.field, parsed.data.choice, auth.session.userId);
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    if (e instanceof ConflictError) return NextResponse.json({ error: e.message, code: e.code }, { status: 409 });
    throw e;
  }
}
