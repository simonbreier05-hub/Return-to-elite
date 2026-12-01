import { describe, expect, it } from "vitest";
import { planHints, type CrewSummary } from "@/lib/ui/tagesplan";

/** F11 (V3-A1-14): „hat X Zimmer, Ziel …“ aus der angezeigten Zuteilung (Crew-Zählung), nie aus dem alten Vorschlagstext. */
const crew = (rooms: number, lo: number, hi: number, state: CrewSummary["state"]): CrewSummary => ({
  id: "a", name: "Aylin Test", rooms, credits: rooms, band: { lo, hi }, state, mix: {} as CrewSummary["mix"], floors: [3], byFloor: {}, roomIds: [],
});

describe("V3-A1-14 Zimmer-Hinweis", () => {
  it("zählt die angezeigten Zimmer, der gespeicherte ROOMS_OUT_OF_BAND-Text wird nicht mehr gezeigt", () => {
    const hints = planHints({ crew: [crew(15, 13, 14, "high")], rooms: [], levelWarnings: [{ code: "ROOMS_OUT_OF_BAND", hkId: "a", message: "Aylin Test hat 12 Zimmer. Ziel sind 13 bis 14." }] });
    expect(hints).toEqual([{ kind: "band", crewId: "a", name: "Aylin Test", count: 15, band: { lo: 13, hi: 14 }, floor: 3 }]);
  });
  it("kein Hinweis im Band", () => {
    expect(planHints({ crew: [crew(13, 13, 14, "balanced")], rooms: [] })).toEqual([]);
  });
});
