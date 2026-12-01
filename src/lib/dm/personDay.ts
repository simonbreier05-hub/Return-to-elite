import { prisma } from "@/lib/db";
import { parseAssignedFloors } from "@/lib/floors";
import { isDoneStatus } from "@/lib/dayplan/dayNumbers";

/** F12b (Simon 4): Tagesdetails einer Person für den Duty Manager — Zimmer/Aufgaben heute, Fortschritt, laufende Pause. Keine Gastdaten, kein Aufgabentext. */
export interface PersonDay {
  id: string;
  name: string;
  role: string;
  floors: number[];
  absent: boolean;
  rooms: { id: string; number: string; floor: number; status: string; paused: boolean }[];
  tasks: { id: string; roomNumber: string; floor: number; code: string; done: boolean }[];
  done: number;
  total: number;
  pause: { targetType: string; targetId: string; roomNumber: string | null; since: string; reason: string | null } | null;
}

export async function loadPersonDay(userId: string, date: string): Promise<PersonDay | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true, assignedFloors: true, floorsOn: true, absentDate: true, sickDate: true } });
  if (!user) return null;
  const [rooms, traces, pause] = await Promise.all([
    prisma.room.findMany({ where: { assignedToId: userId, assignedOn: date }, select: { id: true, number: true, floor: true, status: true, routeOrder: true }, orderBy: [{ routeOrder: "asc" }, { number: "asc" }] }),
    prisma.trace.findMany({ where: { assignedToId: userId, date }, select: { id: true, code: true, status: true, room: { select: { number: true, floor: true } } }, orderBy: { createdAt: "asc" } }),
    prisma.workPause.findFirst({ where: { pausedById: userId, resumedAt: null }, orderBy: { pausedAt: "desc" }, select: { targetType: true, targetId: true, roomId: true, pausedAt: true, reason: true } }),
  ]);
  const pausedRooms = rooms.length
    ? new Set((await prisma.workPause.findMany({ where: { targetType: "ROOM", targetId: { in: rooms.map((r) => r.id) }, resumedAt: null }, select: { targetId: true } })).map((p) => p.targetId))
    : new Set<string>();
  const pauseRoom = pause?.roomId ? await prisma.room.findUnique({ where: { id: pause.roomId }, select: { number: true } }) : null;
  // Supervisor: Etagen gelten immer; Housekeeper/Hausmann nur, wenn heute zugeteilt (`floorsOn`), sonst aus den Zimmern
  const floors = user.role === "supervisor" || user.floorsOn === date
    ? parseAssignedFloors(user.assignedFloors)
    : [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b);
  const tasks = traces.map((t) => ({ id: t.id, roomNumber: t.room.number, floor: t.room.floor, code: t.code, done: t.status === "DONE" }));
  return {
    id: user.id, name: user.name, role: user.role, floors,
    absent: user.absentDate === date || user.sickDate === date,
    rooms: rooms.map((r) => ({ id: r.id, number: r.number, floor: r.floor, status: r.status, paused: pausedRooms.has(r.id) })),
    tasks,
    done: rooms.filter((r) => isDoneStatus(r.status)).length + tasks.filter((t) => t.done).length,
    total: rooms.length + tasks.length,
    pause: pause ? { targetType: pause.targetType, targetId: pause.targetId, roomNumber: pauseRoom?.number ?? null, since: pause.pausedAt.toISOString(), reason: pause.reason } : null,
  };
}
