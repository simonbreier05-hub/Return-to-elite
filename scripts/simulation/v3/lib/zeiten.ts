/**
 * ZIMMERZEITEN nach Drehbuch (Simon 25.11.): Grundwert Abreise 45 / Bleiber 25 × Credit,
 * Zuschläge Wäschewechsel +10, VIP +15, Allergiker +10, Weg +2, Etagenwechsel +5;
 * Faktor Level 2–3 = 1,0 · Level 1 = 1,25 · Trainee = 1,4; Streuung ±20 % je Zimmer (Seed je Tag/HK/Zimmer).
 * Annahme (nicht im Drehbuch): Anreise auf freiem Zimmer (Kontrolle/Auffrischen) = 10 × Credit; Nacharbeit (PICKUP) = 10 Min.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { wuerfel } from "./basis";

export interface BelegZimmer {
  nummer: string; etage: number; kategorie: string; credit: number;
  status: "frei" | "Bleiber" | "Abreise" | "Anreise"; sameDayTurn: boolean; waeschewechsel: boolean; vip: boolean;
  allergikerZimmer: boolean; allergieGast: boolean;
}
export interface Belegung { seed: number | string; zimmer: Map<string, BelegZimmer>; sonder: any }

export function ladeBelegung(datei = path.resolve("docs/simulation/v3/belegung.json")): Belegung {
  const b = JSON.parse(readFileSync(datei, "utf8"));
  const zimmer = new Map<string, BelegZimmer>();
  for (const z of b.tage[0].zimmer) {
    // bewusst nur fachliche Felder übernehmen (keine Gästedaten im Speicher der Rollen)
    zimmer.set(String(z.nummer), {
      nummer: String(z.nummer), etage: z.etage, kategorie: z.kategorie, credit: z.credit, status: z.status, sameDayTurn: !!z.sameDayTurn,
      waeschewechsel: !!z.waeschewechsel, vip: !!z.vip, allergikerZimmer: !!z.allergikerZimmer, allergieGast: !!z.allergieGast,
    });
  }
  return { seed: b.seed ?? 1, zimmer, sonder: b.sonderzimmerTag1 };
}

export type Level = 1 | 2 | 3 | "trainee";
export const levelFaktor = (l: Level) => (l === "trainee" ? 1.4 : l === 1 ? 1.25 : 1);

/** Art laut App-Liste (RoomRow.kind) */
export type Art = "DEPARTURE" | "SAME_DAY_TURN" | "STAYOVER" | "ARRIVAL" | "CARRYOVER" | "EXTRA" | string;

export interface ZeitEingabe {
  nummer: string; art: Art; level: Level; hk: string; etageVorher: number | null; etage: number;
  /** aus App-Liste */
  laundry?: boolean; vip?: boolean; credits?: number; nacharbeit?: boolean;
}

export function zimmerMinuten(b: Belegung, e: ZeitEingabe): { min: number; teile: string } {
  if (e.nacharbeit) return { min: 10, teile: "Nacharbeit 10" };
  const z = b.zimmer.get(e.nummer);
  const credit = z?.credit ?? e.credits ?? 1;
  const abreise = e.art === "DEPARTURE" || e.art === "SAME_DAY_TURN" || z?.status === "Abreise";
  const anreiseFrei = !abreise && (e.art === "ARRIVAL" || (z?.status === "Anreise" && e.art !== "STAYOVER"));
  const grund = abreise ? 45 : anreiseFrei ? 10 : 25;
  let min = grund * credit;
  const teile = [`${grund}×${credit}`];
  if (e.laundry || z?.waeschewechsel) { min += 10; teile.push("Wäsche+10"); }
  if (e.vip || z?.vip) { min += 15; teile.push("VIP+15"); }
  if (z?.allergikerZimmer || z?.allergieGast) { min += 10; teile.push("Allergie+10"); }
  min += 2; teile.push("Weg+2");
  if (e.etageVorher != null && e.etageVorher !== e.etage) { min += 5; teile.push("Etage+5"); }
  const f = levelFaktor(e.level);
  const streu = 0.8 + 0.4 * wuerfel(`${b.seed}|tag1|${e.hk}|${e.nummer}`);
  min = min * f * streu;
  teile.push(`×${f}`, `±${Math.round((streu - 1) * 100)}%`);
  return { min: Math.max(3, Math.round(min)), teile: teile.join(" ") };
}
