import { prisma } from "@/lib/db";
import { broadcast } from "@/lib/realtime";
import { keyed } from "@/lib/i18n/notificationText";
import { notifyFloorLeads } from "./notifyLeads";
import { notifyHousekeeperOfRoomChange } from "./notifyRoomChange";

/**
 * F12b (Simon 3): „Bitte nicht stören“ wurde aufgehoben (vom Personal, Gast-DND erledigt oder Personal-DND beendet) →
 * Supervisor der Etage + Duty Manager (`notifyFloorLeads`) und die heute zugeteilte Housekeeperin (`DND_ENDED`).
 * Wer es selbst aufhebt, wird nicht gemeldet. Nur Zimmernummer — nie Gastdaten. Fehler werden geschluckt.
 */
export async function notifyDndLifted(opts: { roomId: string; actorId?: string | null; now?: Date }): Promise<void> {
  try {
    const room = await prisma.room.findUnique({ where: { id: opts.roomId }, select: { number: true } });
    if (!room) return;
    await notifyFloorLeads({
      roomId: opts.roomId, type: "DND_LIFTED", level: "info", skipUserId: opts.actorId ?? null, now: opts.now,
      message: `Zimmer ${room.number}: „Bitte nicht stören“ aufgehoben.`, key: "notify.dndLifted", vars: { n: room.number },
    });
    await notifyHousekeeperOfRoomChange({ roomId: opts.roomId, kind: "DND_ENDED", actorId: opts.actorId ?? null, now: opts.now });
  } catch {
    /* Meldung darf die Aktion nie scheitern lassen */
  }
}

/**
 * F12b (Simon 1): Der Duty Manager (oder Supervisor) leitet einen Gastwunsch an eine Person weiter → diese Person bekommt
 * eine eigene Meldung (Zimmer + Art des Wunsches, kein Freitext). Sich selbst zuweisen meldet nichts.
 */
export async function notifyGuestRequestForwarded(opts: { requestId: string; assigneeId: string; actorId: string }): Promise<void> {
  if (opts.assigneeId === opts.actorId) return;
  try {
    const [req, user] = await Promise.all([
      prisma.guestRequest.findUnique({ where: { id: opts.requestId }, select: { kind: true, room: { select: { id: true, number: true, floor: true } } } }),
      prisma.user.findUnique({ where: { id: opts.assigneeId }, select: { role: true } }),
    ]);
    if (!req || !user) return;
    const notification = await prisma.notification.create({
      data: {
        type: "GUEST_REQUEST_FORWARDED", level: "warning", targetRole: user.role, targetUserId: opts.assigneeId, roomId: req.room.id,
        message: `Zimmer ${req.room.number} (Etage ${req.room.floor}): Gastwunsch an dich weitergeleitet.`,
        ...keyed("notify.guestRequestForwarded", { n: req.room.number, floor: req.room.floor, kindKey: `guestRequestKind.${req.kind}` }),
      },
    });
    broadcast("notification:new", { notification });
  } catch {
    /* Meldung darf die Aktion nie scheitern lassen */
  }
}
