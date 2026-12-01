"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { useSocket } from "@/components/useSocket";
import { useCoalescedRefetch } from "@/components/useCoalescedRefetch";
import type { AttentionPayload } from "@/lib/dm/attention";

/** Zeitabhängige Punkte (überfällig, Pausendauer) ändern sich ohne Ereignis — daher zusätzlich jede Minute nachladen. */
const TICK_MS = 60_000;

/**
 * F12: Lagebild live — lädt `url` (`/api/dm/attention` für den DM, `/api/team/supervisors` im Live-Board) und lädt bei jedem
 * passenden Ereignis, bei Wiederverbindung/Rückkehr (`app:resync`, O1) und einmal pro Minute nach.
 */
export function useDmAttention<T = AttentionPayload>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      setData(await api<T>(url));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [url]);
  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), TICK_MS);
    return () => window.clearInterval(id);
  }, [load]);
  const soon = useCoalescedRefetch(() => void load(), 1000);
  useSocket({
    "app:resync": () => soon(),
    "guestrequest:new": () => soon(),
    "guestrequest:update": () => soon(),
    "notification:new": () => soon(),
    "work:pause": () => soon(),
    "room:update": () => soon(),
    "arrival:update": () => soon(),
    "dayplan:updated": () => soon(),
    "assignments:applied": () => soon(),
    "user:floors": () => soon(),
  });
  return { data, failed, reload: load };
}
