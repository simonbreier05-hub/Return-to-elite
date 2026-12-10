/**
 * Socket.IO-Ereignisnamen (Vertrag zwischen Server und Oberfläche).
 *
 * Nur Namen, keine Logik: Wer ein Ereignis empfängt, regelt weiter
 * `EVENT_ROLES` in `src/lib/realtime.ts` (Server). Ein neues Ereignis gehört
 * hier UND dort hinein; `tests/shared/contracts.test.ts` prüft den Abgleich.
 */

/** Über `broadcast()` an Rollen gesendet (siehe `EVENT_ROLES`). */
export const BROADCAST_EVENTS = [
  "room:update",
  "clock:update",
  "dayplan:updated",
  "assignments:applied",
  "trace:update",
  "work:pause",
  "roomtask:update",
  "route:reordered",
  "user:floors",
  "workorder:update",
  "note:new",
  "note:update",
  "room:status",
  "attendant:location",
  "arrival:update",
  "guestrequest:new",
  "guestrequest:update",
  "excursion:update",
  "import:applied",
  "import:deleted",
  "planning:floors",
  "redistribution:new",
  "notification:new",
] as const;
export type BroadcastEvent = (typeof BROADCAST_EVENTS)[number];

/** Chat: über `emitTo()` an Räume `chat:<id>` bzw. `user:<id>`, nie über `broadcast()`. */
export const CHAT_EVENTS = [
  "chat:message",
  "chat:receipt",
  "chat:retracted",
  "chat:read",
  "chat:channels",
] as const;
export type ChatEvent = (typeof CHAT_EVENTS)[number];

/** Nur im Browser: das Meldungs-Zentrum fordert damit alle Live-Ansichten zum Nachladen auf. */
export const CLIENT_RESYNC_EVENT = "app:resync" as const;

export type SocketEvent = BroadcastEvent | ChatEvent;
