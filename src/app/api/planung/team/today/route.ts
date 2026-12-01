import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { berlinToday } from "@/lib/import/businessDay";
import { broadcast } from "@/lib/realtime";
import { getDayTeamView, getTeamState } from "@/lib/planung/teamData";
import { AddHkError, addHkForToday } from "@/lib/planung/dayTeamPool";

/**
 * F11 (V3-A1-10): „Team heute“ und „Kraft für heute hinzufügen“ — Supervisor und Duty Manager (requireRole lässt den DM immer durch).
 * GET: Gewählte des Betriebstags mit Rolle/Etage/Schichtende + alle übrigen Zimmermädchen als Auswahl.
 * POST {hkId}: Person ins Tagesteam (auch nicht aktive oder heute abgemeldete), danach planbar und zuteilbar.
 */
export async function GET() {
  const auth = await requireRole(["supervisor"]);
  if (!auth.ok) return auth.response;
  return NextResponse.json(await getDayTeamView(berlinToday()));
}

const Body = z.object({ hkId: z.string().min(1) }).strict();

export async function POST(req: NextRequest) {
  const auth = await requireRole(["supervisor"]);
  if (!auth.ok) return auth.response;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ungültige Angaben.", code: "INVALID_INPUT" }, { status: 400 });
  const date = berlinToday();
  try {
    const added = await addHkForToday(date, parsed.data.hkId, auth.session.userId, async () => (await getTeamState(date)).selected);
    broadcast("assignments:applied", { date });
    return NextResponse.json({ ok: true, added: { id: added.id } });
  } catch (e) {
    if (e instanceof AddHkError) return NextResponse.json({ error: e.message, code: e.code }, { status: 404 });
    throw e;
  }
}
