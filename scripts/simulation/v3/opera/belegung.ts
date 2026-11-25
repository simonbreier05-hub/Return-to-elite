/**
 * Simulation v3 — deterministisches Belegungsmodell Mo 07.12. – Mi 09.12.2026 (fester Seed, nur ERFUNDENE Gäste).
 * Zimmer/Credits/Kategorien aus der offiziellen Zimmerliste (ROOM_LIST, 145 aktive Zimmer; 307 inaktiv, 501–512 gibt es nicht).
 * Ein Bestand für alle drei Tage: Aufenthalte laufen weiter, Wäschewechsel-Zyklus (LINEN_CYCLE) zählt ab dem echten
 * Anreisedatum, auch für Gäste, die schon vor Montag angereist sind.
 * Kein App-Code wird geändert; diese Datei wird nur vom v3-Generator benutzt.
 */
import { ROOM_LIST } from "@/lib/rooms/roomList";
import { ALLERGY_ROOMS, LINEN_CYCLE, addDays, diff } from "../../opera/haus";

export { ALLERGY_ROOMS, LINEN_CYCLE, addDays, diff };
export const SEED = 20261207;
export const DAYS = ["2026-12-07", "2026-12-08", "2026-12-09"] as const;
export const WEEKDAY_DE = ["Mo", "Di", "Mi"];
export const DREHBUCH = ["ruhig", "voll", "normal"];
export const INVENTORY = ROOM_LIST.length; // 145 aktive Zimmer
const D0 = addDays(DAYS[0], -1); // So 06.12.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = mulberry32(SEED);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const shuffle = <T,>(xs: readonly T[]): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const ROOM = new Map(ROOM_LIST.map((r) => [r.number, r]));
export const creditOf = (room: string) => ROOM.get(room)?.credit ?? 1;
export const floorOf = (room: string) => ROOM.get(room)?.floor ?? Number(room[0]);
export const categoryOf = (room: string) => ROOM.get(room)?.category ?? "CLK/DLK";
const isStandard = (room: string) => categoryOf(room) === "CLK/DLK";
/** Erfundener Opera-Zimmerart-Code je Kategorie (wie v2, die App liest nur den Code). */
export const typeCode = (room: string) => ({ "CLK/DLK": Number(room) % 2 ? "CLK" : "DLK", "Junior Suite": "JSK", Suite: "STE", "Deluxe Suite": "DST", Präsidentensuite: "PRS" } as Record<string, string>)[categoryOf(room)] ?? "CLK";

// ───────── Erfundene Namen (plausibel, nicht prominent) ─────────
type Nat = "DE" | "AT" | "CH" | "GB" | "US" | "FR" | "IT" | "ES" | "NL" | "PL" | "JP" | "CN" | "AE" | "SE";
const LANG: Record<Nat, string> = { DE: "DE", AT: "DE", CH: "DE", GB: "EN", US: "EN", FR: "FR", IT: "IT", ES: "ES", NL: "NL", PL: "PL", JP: "JA", CN: "ZH", AE: "AR", SE: "SV" };
const NAMES: Record<Nat, { last: string[]; m: string[]; f: string[] }> = {
  DE: { last: ["Brandner", "Kellermann", "Hollstein", "Rietdorf", "Wendling", "Scharnagl", "Overbeck", "Lindemeyer", "Tessmer", "Kuhlbrodt", "Achterberg", "Möllendorf", "Strießnig", "Bergholz", "Pfannkuch", "Raddatz"], m: ["Jonas", "Malte", "Frank", "Till", "Henning", "Ralf"], f: ["Katrin", "Ines", "Sabine", "Henrike", "Birte", "Anke"] },
  AT: { last: ["Hofstätter", "Lechner", "Moosbrugger", "Aigner", "Stadlmayr", "Pichlmann"], m: ["Florian", "Lukas", "Gernot"], f: ["Theresa", "Veronika", "Johanna"] },
  CH: { last: ["Ammann", "Zbinden", "Rüegg", "Baumberger", "Odermatt"], m: ["Reto", "Urs", "Beat"], f: ["Corinne", "Seraina", "Nadja"] },
  GB: { last: ["Ashworth", "Pennington", "Whitcombe", "Haddleton", "Marsden", "Crowther"], m: ["Oliver", "James", "Rupert"], f: ["Harriet", "Fiona", "Imogen"] },
  US: { last: ["Callahan", "Brockway", "Halvorsen", "McAllister", "Prescott", "Danforth"], m: ["Daniel", "Ryan", "Garrett"], f: ["Megan", "Allison", "Brooke"] },
  FR: { last: ["Roussel", "Vasseur", "Garnier", "Delorme", "Lefebvre"], m: ["Julien", "Mathieu", "Thibault"], f: ["Camille", "Elodie", "Margaux"] },
  IT: { last: ["Bellandi", "Ferraresi", "Montanari", "Rinaldi", "Castellucci"], m: ["Matteo", "Davide", "Lorenzo"], f: ["Giulia", "Chiara", "Federica"] },
  ES: { last: ["Arroyo", "Villalba", "Echeverria", "Castell", "Morales"], m: ["Javier", "Diego", "Alvaro"], f: ["Pilar", "Marta", "Ainhoa"] },
  NL: { last: ["Verhoeven", "Bakker", "Smeets", "Brouwer", "Kuipers"], m: ["Joost", "Bram", "Sander"], f: ["Sanne", "Femke", "Lieke"] },
  PL: { last: ["Wisniewski", "Zielinski", "Grabowski", "Pawlak", "Sadowski"], m: ["Tomasz", "Marek", "Pawel"], f: ["Agnieszka", "Ewa", "Joanna"] },
  JP: { last: ["Takahashi", "Morimoto", "Ishikawa", "Fujiwara", "Nakagawa"], m: ["Kenji", "Haruto", "Daisuke"], f: ["Yuki", "Aiko", "Naomi"] },
  CN: { last: ["Zhou", "Liang", "Xu", "Tang", "Gao"], m: ["Wei", "Hao", "Jun"], f: ["Lin", "Mei", "Xiu"] },
  AE: { last: ["Al Mansoori", "Al Hashemi", "Al Suwaidi", "Al Ketbi"], m: ["Khalid", "Omar", "Saeed"], f: ["Mariam", "Noura", "Hessa"] },
  SE: { last: ["Lindqvist", "Bergström", "Holmgren", "Sandberg"], m: ["Erik", "Johan", "Anders"], f: ["Karin", "Linnea", "Maja"] },
};
// Gewichtung: Berliner Luxushotel im Dezember — viel DE, dazu international
const NAT_WEIGHTS: Nat[] = ["DE", "DE", "DE", "DE", "DE", "DE", "AT", "CH", "GB", "GB", "US", "US", "FR", "IT", "ES", "NL", "PL", "JP", "CN", "AE", "SE"];
const usedNames = new Set<string>();

export interface Trace { dept: "HK" | "HM" | "FO"; code: string; text: string; date: string; marker?: string }
export interface Guest {
  id: number; room: string; arr: string; dep: string;
  salutation: string | null; title: string | null; last: string; first: string | null;
  nat: Nat; lang: string; female: boolean;
  vip: string; adl: number; chl: number; company: string; group: string | null; arrTime: string;
  traces: Trace[];
}

let nextId = 1;
function makeGuest(room: string, arr: string, dep: string, o: { nat?: Nat; company?: string; group?: string; arrTime?: string; vip?: string } = {}): Guest {
  const nat = o.nat ?? pick(NAT_WEIGHTS);
  const female = rnd() < 0.45;
  const pool = NAMES[nat];
  let last = "", first: string | null = null;
  for (let tries = 0; tries < 50; tries++) {
    last = pick(pool.last); first = pick(female ? pool.f : pool.m);
    if (!usedNames.has(`${last}|${first}`)) break;
  }
  usedNames.add(`${last}|${first}`);
  if (rnd() < 0.15) first = null; // Opera-Profil ohne Vorname (kommt vor)
  const de = LANG[nat] === "DE";
  const r = rnd();
  const title = r < 0.02 ? "Prof." : r < 0.1 ? "Dr." : null;
  const salutation = de ? (female ? "Frau" : "Herr") : female ? (rnd() < 0.5 ? "Ms." : "Mrs.") : "Mr.";
  const adl = rnd() < 0.35 ? 1 : 2;
  const chl = adl === 2 && rnd() < 0.1 ? 1 : 0;
  const hh = 13 + Math.floor(rnd() * 9), mm = pick(["00", "15", "30", "45"]);
  return {
    id: nextId++, room, arr, dep, salutation, title, last, first, nat, lang: LANG[nat], female,
    vip: o.vip ?? "", adl, chl, company: o.company ?? "", group: o.group ?? null, arrTime: o.arrTime ?? `${String(hh).padStart(2, "0")}:${mm}`, traces: [],
  };
}

// ───────── Drehbuch-Zahlen ─────────
/** Bestand der Nacht So→Mo (87): Abreisetag → Anzahl. „D4“ = später (10.–14.12.). */
const N0_DEPS = { D1: 25, D2: 12, D3: 18, D4: 32 };
const D1_ARR = { D2: 2, D3: 8, D4: 12 }; // 22
const D1_TURNS = 6;
const GROUP_ROOMS = 28;
const D2_ARR_OTHER = { D3: 6, D4: 34 }; // + 28 Gruppe = 68
const D2_TURNS = 10;
const D3_ARR = 17;
const D3_TURNS = 11;
export const GROUP = { company: "Varenta Pharma", name: "VARENTA VERTRIEBSTAGUNG", arrTime: "14:00", busAnkunft: "14:00", abreise: "2026-12-11" };

/** Feste Sonderzimmer am Tag 1 (Drehbuch). */
export const SPECIAL = { vipSuite: "430", dnd: "214", allergy: ["218", "219"], presidential: "304" };

export interface Model {
  guests: Guest[];
  marks: {
    vipFrueh: { room: string; plannedArrival: string; earlyArrival: string; guestId: number };
    lateCheckout: { room: string; requested: string; guestId: number; hinweis: string };
    reinigungAb13: { room: string; guestId: number };
    dnd: { room: string; time: string; guestId: number };
    allergiker: { room: string; status: string; guestId: number; trace: string }[];
    vipTag1: { room: string; vip: string; status: string; guestId: number }[];
    gruppe: { name: string; company: string; rooms: string[]; ankunft: string; abreise: string };
  };
}

const futureDep = () => pick(["2026-12-10", "2026-12-10", "2026-12-11", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"]);

export function buildModel(): Model {
  const all = ROOM_LIST.map((r) => r.number);
  const guests: Guest[] = [];
  /** Zimmer frei für eine Anreise am Tag T (niemand schläft in der Nacht T→T+1 dort). */
  const availableOn = (T: string) => all.filter((r) => !guests.some((g) => g.room === r && g.arr <= T && g.dep > T));
  const departingOn = (T: string) => new Set(guests.filter((g) => g.dep === T).map((g) => g.room));

  // ── Nacht So→Mo: 87 belegt ──
  const lcoRoom = shuffle(all.filter((r) => isStandard(r) && floorOf(r) === 3))[0];
  const ab13Room = shuffle(all.filter((r) => isStandard(r) && floorOf(r) === 1))[0];
  const fixed: [string, keyof typeof N0_DEPS, string, Partial<Parameters<typeof makeGuest>[3]>][] = [
    [SPECIAL.vipSuite, "D1", "2026-12-03", {}],
    [lcoRoom, "D1", "2026-12-04", {}],
    [SPECIAL.dnd, "D3", "2026-12-05", {}],
    ["218", "D2", "2026-12-04", {}],
    [ab13Room, "D4", "2026-12-04", {}],
    [SPECIAL.presidential, "D4", "2026-12-04", { vip: "V1", nat: "AE" }],
  ];
  const left = { ...N0_DEPS };
  const depOf = (k: keyof typeof N0_DEPS) => (k === "D1" ? DAYS[0] : k === "D2" ? DAYS[1] : k === "D3" ? DAYS[2] : futureDep());
  for (const [room, k, arr, o] of fixed) { left[k]--; guests.push(makeGuest(room, arr, depOf(k), o)); }
  const taken = new Set(fixed.map((f) => f[0]));
  const others = shuffle(all.filter((r) => !taken.has(r) && r !== "219")).slice(0, 87 - fixed.length);
  const kinds = shuffle((Object.keys(left) as (keyof typeof N0_DEPS)[]).flatMap((k) => Array.from({ length: left[k] }, () => k)));
  others.forEach((room, i) => {
    const arr = addDays(D0, -Math.floor(rnd() * 6)); // 01.–06.12.
    guests.push(makeGuest(room, arr, depOf(kinds[i])));
  });
  const n0 = [...guests];

  // ── Tag 1 Mo 07.12.: 22 Anreisen, 6 Turns ──
  {
    const T = DAYS[0];
    const dep = departingOn(T);
    const turnRooms = [SPECIAL.vipSuite, ...shuffle([...dep].filter((r) => r !== SPECIAL.vipSuite && r !== lcoRoom)).slice(0, D1_TURNS - 1)];
    const vacant = shuffle(availableOn(T).filter((r) => !dep.has(r) && r !== "219"));
    const vip2Room = vacant.find((r) => categoryOf(r) === "Junior Suite")!;
    const plain = vacant.filter((r) => r !== vip2Room);
    const rooms = [...turnRooms, "219", vip2Room, ...plain.slice(0, 22 - turnRooms.length - 2)];
    // 430 und 219 reisen fest am 10.12. ab (zählen zu „später“), die übrigen 20 nach Drehbuch
    const deps = shuffle([...Array(D1_ARR.D2).fill(DAYS[1]), ...Array(D1_ARR.D3).fill(DAYS[2]), ...Array(D1_ARR.D4 - 2).fill("")]);
    let di = 0;
    rooms.forEach((room) => {
      const o: Partial<Parameters<typeof makeGuest>[3]> = {};
      const forced = room === SPECIAL.vipSuite || room === "219";
      let d: string = forced ? "2026-12-10" : deps[di++] || futureDep();
      if (room === SPECIAL.vipSuite) { o.vip = "V1"; o.arrTime = "15:00"; o.nat = "CH"; d = "2026-12-10"; }
      if (room === vip2Room) { o.vip = "V2"; o.arrTime = "17:00"; o.nat = "US"; }
      if (room === "219") o.nat = "GB";
      guests.push(makeGuest(room, T, d, o));
    });
  }
  // Tag-1-Sicht: kein weiterer VIP außer den drei festen (304 Bleiber, 430 Anreise, JS-Anreise)
  // ── Tag 2 Di 08.12.: Gruppe 28 Zimmer + 40 weitere Anreisen, 10 Turns ──
  const groupRooms: string[] = [];
  {
    const T = DAYS[1];
    const dep = departingOn(T);
    const vacant = availableOn(T).filter((r) => !dep.has(r));
    // Gruppe: Standardzimmer, möglichst blockweise auf Etage 3 und 4, aus freien Zimmern
    const gPool = [...vacant.filter((r) => isStandard(r) && (floorOf(r) === 3 || floorOf(r) === 4)), ...vacant.filter((r) => isStandard(r) && floorOf(r) !== 3 && floorOf(r) !== 4)];
    groupRooms.push(...gPool.slice(0, GROUP_ROOMS));
    const turnRooms = shuffle([...dep]).slice(0, D2_TURNS);
    const restVacant = shuffle(vacant.filter((r) => !groupRooms.includes(r)));
    const otherRooms = [...turnRooms, ...restVacant.slice(0, D2_ARR_OTHER.D3 + D2_ARR_OTHER.D4 - D2_TURNS)];
    groupRooms.forEach((room, i) => guests.push(makeGuest(room, T, GROUP.abreise, {
      nat: i % 9 === 4 ? "AT" : i % 9 === 7 ? "CH" : "DE", company: GROUP.company, group: GROUP.name, arrTime: GROUP.arrTime, vip: i === 0 ? "V3" : "",
    })));
    const deps = shuffle([...Array(D2_ARR_OTHER.D3).fill(DAYS[2]), ...Array(D2_ARR_OTHER.D4).fill("")]);
    otherRooms.forEach((room, i) => guests.push(makeGuest(room, T, deps[i] || futureDep(), { vip: i % 13 === 5 ? "V2" : "" })));
  }
  // ── Tag 3 Mi 09.12.: 17 Anreisen, 11 Turns ──
  {
    const T = DAYS[2];
    const dep = departingOn(T);
    const vacant = shuffle(availableOn(T).filter((r) => !dep.has(r)));
    const rooms = [...shuffle([...dep]).slice(0, D3_TURNS), ...vacant.slice(0, D3_ARR - D3_TURNS)];
    rooms.forEach((room, i) => guests.push(makeGuest(room, T, futureDep(), { vip: i === 3 ? "V1" : "" })));
  }

  // ── Traces ──
  const byRoomOn = (room: string, pred: (g: Guest) => boolean) => guests.find((g) => g.room === room && pred(g))!;
  const T1 = DAYS[0];
  const add = (g: Guest, dept: Trace["dept"], code: string, text: string, date: string, marker?: string) => g.traces.push({ dept, code, text, date, ...(marker ? { marker } : {}) });
  const n0Stay = (g: Guest) => g.arr < T1 && g.dep > T1;
  const arrT1 = (g: Guest) => g.arr === T1;
  const depT1 = (g: Guest) => g.dep === T1 && g.arr < T1;

  const vipSuiteGuest = byRoomOn(SPECIAL.vipSuite, arrT1);
  const lcoGuest = byRoomOn(lcoRoom, depT1);
  const ab13Guest = byRoomOn(ab13Room, n0Stay);
  const dndGuest = byRoomOn(SPECIAL.dnd, n0Stay);
  const g218 = byRoomOn("218", n0Stay);
  const g219 = byRoomOn("219", arrT1);
  const g304 = byRoomOn(SPECIAL.presidential, n0Stay);
  const arrivals1 = guests.filter(arrT1);
  const vip2 = arrivals1.find((g) => g.vip === "V2")!;
  const plainArr = arrivals1.filter((g) => !g.vip && g.room !== "219");
  const plainStay = n0.filter((g) => n0Stay(g) && ![SPECIAL.dnd, "218", ab13Room, SPECIAL.presidential].includes(g.room));
  const plainDep = n0.filter((g) => depT1(g) && g.room !== lcoRoom && g.room !== SPECIAL.vipSuite);

  // Kinder für die Kinderbett-/Zustellbett-Traces
  plainArr[0].adl = 2; plainArr[0].chl = 1;
  plainArr[1].adl = 2; plainArr[1].chl = 1;
  add(g219, "HK", "ALG", "Allergie Nuesse: keine Nuesse in Amenity/Minibar", T1, "allergie");
  add(g218, "HK", "ALG", "Allergie Federn: federfreie Bettwaren, keine Daunenkissen", T1, "allergie");
  add(vipSuiteGuest, "HK", "VIP", "VIP Amenity: Obstteller und Willkommenskarte", T1);
  add(vip2, "HK", "VIP", "VIP Amenity: Obstteller und Willkommenskarte", T1);
  add(g304, "HK", "VIP", "VIP: taeglich frische Blumen im Salon", T1);
  add(plainArr[0], "HM", "XBED", "Kinderbett (Baby cot) bitte aufstellen", T1);
  add(plainArr[1], "HM", "XBED", "Extra bed for 1 child", T1);
  add(plainArr[2], "HM", "TWIN", "Twin beds please", T1);
  add(plainArr[3], "FO", "BDAY", "Geburtstag: Gratulationskarte und kleiner Kuchen", T1);
  add(plainArr[4], "HK", "HK", "Extra-Kissen (2 zusaetzliche Kopfkissen)", T1);
  add(plainStay[0], "HK", "HK", "Extra-Kissen und Wolldecke", T1);
  add(ab13Guest, "HK", "HK", "Reinigung erst ab 13 Uhr", T1, "reinigungAb13");
  add(lcoGuest, "FO", "LCO", "Late Check-out Wunsch 14:00", T1, "lateCheckout");
  add(plainDep[0], "FO", "FO", "Taxi zum Flughafen 10:30 bestellt", T1);

  // Tag 2 / Tag 3: einige Traces (nur JSON, keine PDFs)
  const T2 = DAYS[1], T3 = DAYS[2];
  const g2 = guests.filter((g) => g.arr === T2);
  const groupLead = g2.find((g) => g.group && g.vip)!;
  add(groupLead, "FO", "GRP", "Gruppenleitung VARENTA: Rooming List an FO, Bus 14:00", T2);
  g2.filter((g) => g.group).forEach((g) => add(g, "HK", "GRP", "Gruppe VARENTA: Willkommensbrief und Tagungsmappe aufs Zimmer", T2));
  g2.filter((g) => !g.group).slice(0, 6).forEach((g, i) => add(g, i % 3 === 0 ? "HM" : i % 3 === 1 ? "HK" : "FO", ["XBED", "HK", "FO"][i % 3], ["Extra bed for 1 child", "Extra-Kissen bitte", "Spaete Anreise ca. 23:00"][i % 3], T2));
  g2.filter((g) => g.vip && !g.group).forEach((g) => add(g, "HK", "VIP", "VIP Amenity: Obstteller und Willkommenskarte", T2));
  add(ab13Guest, "HK", "HK", "Reinigung erst ab 13 Uhr", T2, "reinigungAb13");
  const g3 = guests.filter((g) => g.arr === T3);
  g3.slice(0, 4).forEach((g, i) => add(g, i % 2 ? "HM" : "HK", i % 2 ? "TWIN" : "HK", i % 2 ? "Twin beds please" : "Allergie Federn: federfreie Bettwaren", T3));
  g3.filter((g) => g.vip).forEach((g) => add(g, "HK", "VIP", "VIP Amenity: Obstteller und Willkommenskarte", T3));
  add(groupLead, "FO", "GRP", "Gruppe VARENTA: Tagungsraum ab 08:00, Zimmerreinigung bitte nach 09:00", T3);

  return {
    guests,
    marks: {
      vipFrueh: { room: SPECIAL.vipSuite, plannedArrival: "15:00", earlyArrival: "11:30", guestId: vipSuiteGuest.id },
      lateCheckout: { room: lcoRoom, requested: "14:00", guestId: lcoGuest.id, hinweis: "Nur als Trace; FO trägt den Late Check-out um 11:00 von Hand ein (nicht in der Departures-Spalte Time)." },
      reinigungAb13: { room: ab13Room, guestId: ab13Guest.id },
      dnd: { room: SPECIAL.dnd, time: "09:30", guestId: dndGuest.id },
      allergiker: [
        { room: "218", status: "Bleiber", guestId: g218.id, trace: "Federn" },
        { room: "219", status: "Anreise", guestId: g219.id, trace: "Nüsse" },
      ],
      vipTag1: [
        { room: SPECIAL.vipSuite, vip: "V1", status: "Anreise (Same-Day-Turn)", guestId: vipSuiteGuest.id },
        { room: vip2.room, vip: vip2.vip, status: "Anreise", guestId: vip2.id },
        { room: SPECIAL.presidential, vip: "V1", status: "Bleiber", guestId: g304.id },
      ],
      gruppe: { name: GROUP.name, company: GROUP.company, rooms: [...groupRooms].sort(), ankunft: `${DAYS[1]} ${GROUP.busAnkunft} (Bus)`, abreise: GROUP.abreise },
    },
  };
}

// ───────── Sichten je Tag ─────────
export const departingOn = (g: Guest, T: string) => g.dep === T && g.arr < T;
export const stayingOn = (g: Guest, T: string) => g.arr < T && g.dep > T;
export const arrivingOn = (g: Guest, T: string) => g.arr === T;
/** In den Morgenlisten von Tag T sichtbar (im Haus oder Anreise heute). */
export const visibleOn = (g: Guest, T: string) => g.arr <= T && g.dep >= T && !(g.arr === T && g.dep === T);
export const nightsSoFar = (g: Guest, T: string) => diff(g.arr, T);
export const linenDue = (g: Guest, T: string) => stayingOn(g, T) && nightsSoFar(g, T) % LINEN_CYCLE === 0;

export function tracesOn(m: Model, T: string) {
  return m.guests.flatMap((g) => g.traces.filter((t) => t.date === T && visibleOn(g, T)).map((t) => ({ guest: g, ...t })))
    .sort((a, b) => a.guest.room.localeCompare(b.guest.room) || a.code.localeCompare(b.code));
}

export function forecastLine(m: Model, date: string) {
  const persons = (gs: Guest[]) => gs.reduce((a, g) => a + g.adl + g.chl, 0);
  const inHouse = m.guests.filter((g) => g.arr <= date && g.dep > date);
  let occ = inHouse.length, arr = m.guests.filter((g) => g.arr === date).length, dep = m.guests.filter((g) => g.dep === date).length, pers = persons(inHouse);
  if (date < D0) { const k = diff(date, D0); return { date, occ: 87 + k * 4, arr: 18 + (k % 5), dep: 21 + (k % 4), ooo: 0, persons: 140 + k * 6 }; }
  if (date === D0) dep = 21; // Abreisen am Sonntag kennt das Modell nicht (Gäste vor dem Bestand)
  // Nach Mi: weitere Buchungen, die noch nicht im Modell stehen (Opera kennt sie schon)
  // (je Tag a(j) zusätzliche Anreisen mit 2 Nächten: belegt +a(j)+a(j−1), Abreisen +a(j−2))
  if (date > DAYS[2]) {
    const j = diff(DAYS[2], date), a = (k: number) => (k >= 1 ? 14 + ((k * 5) % 9) : 0);
    occ += a(j) + a(j - 1); arr += a(j); dep += a(j - 2); pers += Math.round((a(j) + a(j - 1)) * 1.7);
  }
  return { date, occ: Math.min(occ, INVENTORY), arr, dep, ooo: 0, persons: pers };
}
