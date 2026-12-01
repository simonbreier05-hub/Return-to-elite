import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { berlinToday } from "@/lib/import/businessDay";
import { savedTeamFor } from "./savedTeam";

/**
 * F11 (V3-A1-10): Wer heute als Zimmermädchen planbar ist = aktiv (`hkActive`) ODER vom Supervisor/DM für heute ins Tagesteam
 * geholt (Setting `planningTeam`, „Kraft für heute hinzufügen“). `hkActive` selbst wird dabei nie geändert — die Ausnahme gilt nur
 * für diesen Betriebstag. Jede Abfrage „welche Housekeeper gibt es heute“ nimmt diese Bedingung statt `hkActive: true`.
 */
export async function hkPoolWhere(date: string = berlinToday()) {
  const extra = (await savedTeamFor(date))?.hk ?? [];
  return { role: "room_attendant", OR: [{ hkActive: true }, ...(extra.length ? [{ id: { in: extra } }] : [])] };
}

export class AddHkError extends Error {
  constructor(public code: "HK_NOT_FOUND", message: string) { super(message); }
}

/**
 * „Kraft für heute hinzufügen“: Person kommt ins Tagesteam (Setting `planningTeam`), eine heutige Abmeldung/Krankmeldung wird
 * aufgehoben (sie ist ja da). Ohne gespeichertes Team für heute wird die Vorbelegung (`defaultHk`) übernommen und ergänzt.
 * Logbuch nur mit Ids, keine Namen.
 */
export async function addHkForToday(date: string, hkId: string, actorId: string, defaultTeam: () => Promise<{ hk: string[]; sup: string[]; hm: string[] }>) {
  const user = await prisma.user.findFirst({ where: { id: hkId, role: "room_attendant" }, select: { id: true, name: true, absentDate: true, sickDate: true } });
  if (!user) throw new AddHkError("HK_NOT_FOUND", "Zimmermädchen nicht gefunden.");
  const team = (await savedTeamFor(date)) ?? (await defaultTeam());
  const hk = team.hk.includes(hkId) ? team.hk : [...team.hk, hkId];
  const value = JSON.stringify({ date, hk, sup: team.sup, hm: team.hm });
  await prisma.setting.upsert({ where: { key: "planningTeam" }, create: { key: "planningTeam", value }, update: { value } });
  if (user.absentDate === date || user.sickDate === date) {
    await prisma.user.update({ where: { id: hkId }, data: { ...(user.absentDate === date ? { absentDate: null } : {}), ...(user.sickDate === date ? { sickDate: null } : {}) } });
  }
  await audit({ action: "PLANNING_TEAM_HK_ADDED", userId: actorId, meta: { date, hkId } });
  return { id: user.id, name: user.name };
}
