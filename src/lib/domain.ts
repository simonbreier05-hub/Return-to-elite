/**
 * Dünner Re-Export (T1): Rollen, Status und Zod-Enums liegen jetzt in
 * `@stayclean/shared` (packages/shared/src/domain.ts). Neue gemeinsame Typen
 * und Zod-Schemas nur dort anlegen. Bestehende Importe von "@/lib/domain"
 * funktionieren unverändert weiter.
 */
export * from "@stayclean/shared/domain";

/**
 * The real property (Hotel de Rome Berlin) — digitized from the
 * housekeeping floor-plan binder. Re-exported here so existing imports of
 * `HOTEL` / `roomNumbersForFloor` from "@/lib/domain" keep working; the
 * floor-by-floor data itself, the elevator wayfinding card, and the
 * non-lettable floor facilities (HSK offices, lifts, fire escapes) live in
 * src/lib/floorplan/hotelDeRome.ts — see that file for confidence notes.
 * (Hotel-Stammdaten, kein Vertrag: bleiben bewusst außerhalb von shared.)
 */
export {
  HOTEL,
  FLOORS,
  FLOOR_PLAN,
  ELEVATOR_WAYFINDING,
  FLOOR_FACILITIES,
  roomNumbersForFloor,
  planEntryFor,
  primaryHskFor,
  type RoomPlanEntry,
  type WayfindingLeg,
  type FloorFacilityEntry,
} from "./floorplan/hotelDeRome";
