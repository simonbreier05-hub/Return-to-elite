import { now as clockNow } from "@/lib/clock";
import { isOrphanedRoom, type OrphanReason } from "@/lib/rooms/orphaned";
import { prisma } from "@/lib/db";
import { berlinToday } from "@/lib/import/businessDay";
import { loadRoomRows } from "@/lib/lists/dayRows";
import { assignedToday, hubDay } from "@/lib/dayplan/hubDay";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/domain";
import { checkTransition } from "@/lib/stateMachine";
import { activePauses, type PauseView } from "@/lib/work/pauseData";
import { sessionSeesMessages } from "@/lib/work/messages";
import { hkPoolWhere } from "@/lib/planung/dayTeamPool";

/** Status, die das Detail-Modal von sich aus anbietet. Gesperrt/Nacharbeit/Mangel haben eigene Wege (DND-Knopf, Mängelmeldung). */
const OFFERED: RoomStatus[] = ["DIRTY", "IN_PROGRESS", "CLEAN", "INSPECTED", "GREEN_OPT_OUT", "OUT_OF_SERVICE", "OUT_OF_ORDER"];

export interface RoomDetail {
  id: string; number: string; floor: number; section: string; type: string;
  status: RoomStatus; blockReason: string | null; oooUntil: string | null; /** F2: Sperrgrund (alle Rollen, die das Zimmer sehen) */ oooReason: string | null; reworkNote: string | null; occupancy: string | null;
  isCheckoutToday: boolean;
  assignedTo: { id: string; name: string; dailyNumber: number | null } | null;
  /** Tagesplan-Infos (nur wenn es einen Plan für heute gibt). */
  day: { kind: string | null; laundry: boolean; vip: boolean; eta: string | null; guest: string | null; pax: number | null; credits: number } | null;
  guestDndActive: boolean;
  /** F10: verwaist (Kraft krank/abgemeldet oder nach ihrem Schichtende, Zimmer offen) — nur Supervisor/DM. */
  orphaned: OrphanReason | null;
  traces: { id: string; code: string; text: string; dept: string; status: string; doneAt: string | null }[];
  notes: { id: string; body: string; status: "OPEN" | "DONE"; kind: string; author: { name: string; role: string }; createdAt: string; roomId: string }[];
  /** Aktive Pause des Zimmers (Grund-Code, seit, von wem). */
  pause: PauseView | null;
  /** Darf die anfragende Person Nachrichten an dieses Zimmer sehen/schreiben (src/lib/work/access.ts)? */
  canMessage: boolean;
  defects: { id: string; category: string; note: string; workOrder: { status: string } | null; reportedBy: { name: string; role: string } | null }[];
  guestRequests: { id: string; kind: string; detail: string | null; status: string; createdAt: string }[];
  /** Zimmer-Logbuch: letzte Änderungen an diesem Zimmer (nie Texte, nur Art + Zeit + Person). */
  logbook: { id: string; action: string; at: string; by: string | null; from: string | null; to: string | null }[];
  allowedStatuses: RoomStatus[];
  /** Bitte-nicht-stören (Sperre mit Grund DND) ist von diesem Status aus erlaubt. */
  canBlock: boolean;
  /** F4 (H3): `skill` = Stufe und Einschränkungen — nur für Supervisor/Duty Manager gefüllt, nie für andere Rollen. */
  attendants: { id: string; name: string; dailyNumber: number | null; skill?: { level: number; restrictions: string[] } }[];
  /** F11 (V3-A1-04): erwartete Anreise ins Zimmer (nur Id, keine Gastdaten) und ob die Rolle sie bearbeiten darf (Front Office/DM). */
  arrivalId: string | null;
  canEditArrival: boolean;
}

/**
 * Alles, was das Zimmer-Detail-Modal für Duty Manager/Supervisor braucht — eine Abfrage. `idOrNumber` darf die Zimmer-Id
 * oder die Zimmernummer sein (Hausmann-Liste kennt nur die Nummer). Gast nur als Kurzname, keine Altersangaben.
 */
export async function getRoomDetail(idOrNumber: string, role: string, viewer?: { role: string; userId: string }): Promise<RoomDetail | null> {
  const room = await prisma.room.findFirst({
    where: { OR: [{ id: idOrNumber }, { number: idOrNumber }] },
    include: { assignedTo: { select: { id: true, name: true, dailyNumber: true } } },
  });
  if (!room) return null;
  const today = berlinToday();
  const hub = await hubDay();
  const date = hub.ready ? hub.date : null;
  const [rows, traces, notes, defects, guestRequests, audits, attendants] = await Promise.all([
    date ? loadRoomRows(date, { roomIds: [room.id] }, null) : Promise.resolve([]),
    prisma.trace.findMany({ where: { roomId: room.id, date: today }, orderBy: { createdAt: "asc" } }),
    prisma.roomNote.findMany({ where: { roomId: room.id, archivedAt: null }, orderBy: { createdAt: "desc" }, take: 20, include: { author: { select: { name: true, role: true } } } }),
    prisma.defect.findMany({ where: { roomId: room.id }, include: { workOrder: true, reportedBy: { select: { name: true, role: true } } }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.guestRequest.findMany({ where: { roomId: room.id, status: { in: ["RECEIVED", "IN_PROGRESS"] } }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.auditLog.findMany({ where: { roomId: room.id }, orderBy: { createdAt: "desc" }, take: 15 }),
    prisma.user.findMany({ where: await hkPoolWhere(today), select: { id: true, name: true, dailyNumber: true, hkLevel: true, hkRestrictions: true }, orderBy: { name: "asc" } }),
  ]);
  const arrival = await prisma.arrival.findFirst({ where: { roomId: room.id, status: "EXPECTED" }, select: { id: true }, orderBy: { createdAt: "desc" } });
  const [pauses, canMessage] = await Promise.all([activePauses("ROOM", [room.id]), viewer ? sessionSeesMessages(viewer, room.id) : Promise.resolve(role === "duty_manager")]);
  const userIds = [...new Set(audits.map((a) => a.userId).filter((x): x is string => !!x))];
  const users = new Map((await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  const row = rows[0];
  const hubReady = !!date;
  const assigned = hubReady && assignedToday(room.assignedOn, today) ? room.assignedTo : null;
  return {
    id: room.id, number: room.number, floor: room.floor, section: room.section, type: room.type,
    status: room.status as RoomStatus, blockReason: room.blockReason, oooUntil: room.oooUntil?.toISOString() ?? null, oooReason: room.oooReason ?? null,
    reworkNote: room.reworkNote, occupancy: room.occupancy, isCheckoutToday: hubReady && room.isCheckoutToday,
    assignedTo: assigned,
    day: row && row.kind ? { kind: row.kind, laundry: row.laundry, vip: row.vip, eta: row.eta, guest: row.guest, pax: row.pax, credits: row.credits } : null,
    guestDndActive: guestRequests.some((g) => g.kind === "DND"),
    orphaned: assigned ? isOrphanedRoom({ status: room.status, assignedToId: room.assignedToId, assignedOn: room.assignedOn }, await prisma.user.findUnique({ where: { id: assigned.id }, select: { sickDate: true, absentDate: true, shiftEnd: true, shiftEndToday: true, shiftEndOn: true } }) ?? undefined, today, clockNow()) : null,
    traces: traces.map((t) => ({ id: t.id, code: t.code, text: t.text, dept: t.dept, status: t.status, doneAt: t.doneAt?.toISOString() ?? null })),
    notes: notes.filter((n) => canMessage || n.kind !== "MESSAGE").map((n) => ({ id: n.id, body: n.body, status: n.status as "OPEN" | "DONE", kind: n.kind, author: n.author, createdAt: n.createdAt.toISOString(), roomId: n.roomId })),
    pause: room.status === "IN_PROGRESS" ? pauses.get(room.id) ?? null : null,
    canMessage,
    defects: defects.map((d) => ({ id: d.id, category: d.category, note: d.note, workOrder: d.workOrder ? { status: d.workOrder.status } : null, reportedBy: d.reportedBy })),
    guestRequests: guestRequests.map((g) => ({ id: g.id, kind: g.kind, detail: g.detail, status: g.status, createdAt: g.createdAt.toISOString() })),
    logbook: audits.map((a) => ({ id: a.id, action: a.action, at: a.createdAt.toISOString(), by: a.userId ? users.get(a.userId) ?? null : null, from: a.fromStatus, to: a.toStatus })),
    allowedStatuses: OFFERED.filter((s) => ROOM_STATUSES.includes(s) && checkTransition(role as never, room.status as RoomStatus, s).ok),
    canBlock: checkTransition(role as never, room.status as RoomStatus, "BLOCKED").ok,
    attendants: attendants.map(({ hkLevel, hkRestrictions, ...a }) => (role === "supervisor" || role === "duty_manager"
      ? { ...a, skill: { level: hkLevel, restrictions: hkRestrictions ? hkRestrictions.split(",").filter(Boolean) : [] } } : a)),
    arrivalId: arrival?.id ?? null,
    // gleiche Regel wie PATCH /api/arrivals/[id]: alle Felder nur Front Office und Duty Manager
    canEditArrival: role === "front_office" || role === "duty_manager",
  };
}
