/**
 * @stayclean/shared: gemeinsame Verträge für Oberfläche und Server.
 * Regel: kein Prisma, kein Node-/Next-Servercode, keine Gastdaten-Beispiele
 * (Prüfung: tests/shared/contracts.test.ts).
 */
export * from "./domain";
export * from "./importSchema";
export * from "./events";
export * from "./views";
