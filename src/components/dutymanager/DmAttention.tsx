"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/components/api";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { errorText } from "@/lib/i18n/errorText";
import type { TKey } from "@/lib/i18n/translations";
import type { IconName } from "@/lib/ui/icons";
import type { Tone } from "@/lib/ui/tone";
import type { AttentionItem, AttentionKind, AttentionPayload, AttentionSeverity } from "@/lib/dm/attention";
import LiveRoomModal from "@/components/lists/LiveRoomModal";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { ListRow } from "@/components/ui/ListRow";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { GlassSelect } from "@/components/supervisor/SupervisorParts";

const KIND_ICON: Record<AttentionKind, IconName> = {
  ARRIVAL_OVERDUE: "log-in", ARRIVAL_AT_RISK: "clock", ORPHANED: "user", GUEST_REQUEST: "bell", PAUSE_OVER: "pause",
  BEHIND_PLAN: "chart", BACKLOG: "list", FLOOR_NO_SUP: "triangle-alert", STAFF_NO_FLOOR: "users",
};
const SEVERITY_TONE: Record<AttentionSeverity, Tone> = { critical: "danger", warning: "warning", info: "info" };
const SEVERITY_KEY: Record<AttentionSeverity, TKey> = { critical: "dmAttention.sevCritical", warning: "dmAttention.sevWarning", info: "dmAttention.sevInfo" };

/**
 * F12 „Braucht Aufmerksamkeit“ (DM-Startseite, ganz oben): dringendste Punkte zuerst; Antippen öffnet das Zimmerfenster
 * (`LiveRoomModal`) oder öffnet „Team“ (/duty-manager/team). Leer = „Alles im Plan“. Darunter offene Gastwünsche mit
 * „Übernehmen“/„Erledigt“ (dieselben Wege wie `/supervisor/guest-requests`; der Gast sieht den Status beim nächsten Abruf).
 */
export function DmAttention({ data, failed, currentUserId, onChanged }: { data: AttentionPayload | null; failed: boolean; currentUserId: string; onChanged: () => void }) {
  const { t, fmt } = useLocale();
  const router = useRouter();
  const [room, setRoom] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // F12b (Simon 1): Gastwunsch weiterleiten — offene Auswahl je Wunsch (Id) und gewählte Person
  const [forwarding, setForwarding] = useState<{ id: string; to: string } | null>(null);

  const text = (i: AttentionItem): string => {
    const v = { ...i.vars };
    if (i.kind === "GUEST_REQUEST") v.kind = t(`guestRequestKind.${i.vars.kind}` as TKey);
    if (i.kind === "ORPHANED") v.reason = t(`dmAttention.reason${i.vars.reason}` as TKey);
    if (i.kind === "STAFF_NO_FLOOR") v.name = `${i.vars.name} (${t(`dayTeam.role${i.vars.role}` as TKey)})`;
    const base = t(`dmAttention.${i.kind}` as TKey, v);
    // F12b (Simon 5): Gast bei Anreisen mit Kurznamen
    const withGuest = i.guest ? `${base} · ${i.guest}` : base;
    return i.vars.vip ? `${withGuest} · ${t("dmAttention.vip")}` : withGuest;
  };

  const open = (i: AttentionItem) => {
    if (i.roomNumber) return setRoom(i.roomNumber);
    // Personen/Etagen-Besetzung stehen unter „Team“ (eigene Seite, F12-Aufteilung).
    if (i.userId || i.kind === "FLOOR_NO_SUP") router.push("/duty-manager/team");
  };

  const patch = async (id: string, body: { status?: string; assignedToId?: string }) => {
    setBusy(id);
    setError(null);
    try {
      await api(`/api/guest-requests/${id}`, { method: "PATCH", body });
      onChanged();
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      setBusy(null);
    }
  };

  const items = data?.items ?? [];
  // Vorgeschlagene (HK des Zimmers, Supervisor der Etage) zuerst, dann das übrige Tagesteam
  const forwardOptions = (suggested: string[]) => {
    const all = data?.forwardTargets ?? [];
    const label = (p: (typeof all)[number]) => `${p.name} (${t(`dayTeam.role${p.role}` as TKey)})`;
    return [
      ...all.filter((p) => suggested.includes(p.id)).map((p) => ({ value: p.id, label: `${label(p)} · ${t("dmAttention.suggested")}` })),
      ...all.filter((p) => !suggested.includes(p.id)).map((p) => ({ value: p.id, label: label(p) })),
    ];
  };
  return (
    <GlassCard as="section" aria-labelledby="dm-attention-title" className="flex flex-col gap-4" warm={items.length > 0}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="dm-attention-title" className="text-title-22 text-text-primary">{t("dmAttention.title")}</h2>
        {data && <span className="text-label text-accent-text">{items.length}</span>}
      </div>
      {failed && !data && <Banner tone="warning" title={t("dmAttention.loadFailed")} />}
      {data && items.length === 0 && <Banner tone="info" icon="check" title={t("dmAttention.allGood")} detail={t("dmAttention.allGoodHint")} />}
      {items.length > 0 && (
        <ul className="flex flex-col gap-2" data-testid="dm-attention-list">
          {items.map((i) => (
            <li key={i.key} data-kind={i.kind}>
              <ListRow
                icon={KIND_ICON[i.kind]}
                title={text(i)}
                subtitle={i.since && i.kind !== "ARRIVAL_AT_RISK" ? t("dmAttention.since", { time: fmt.time(i.since) }) : undefined}
                pill={{ label: t(SEVERITY_KEY[i.severity]), tone: SEVERITY_TONE[i.severity] }}
                onClick={i.roomNumber || i.userId || i.kind === "FLOOR_NO_SUP" ? () => open(i) : undefined}
              />
            </li>
          ))}
        </ul>
      )}

      {data && (
        <div className="flex flex-col gap-3" data-testid="dm-guest-requests">
          <SectionLabel as="h3" icon="bell" title={t("dmAttention.requestsTitle")} count={data.guestRequests.length} />
          {error && <Banner tone="warning" title={error} />}
          {data.guestRequests.length === 0 ? (
            <p className="text-body-16 text-text-muted">{t("dmAttention.requestsEmpty")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.guestRequests.map((g) => (
                <li key={g.id} className="glass flex flex-wrap items-center gap-3 rounded-(--glass-radius-md) px-4 py-3" data-request={g.id}>
                  <button type="button" className="tap text-body-18 text-text-primary underline-offset-4 hover:underline" onClick={() => setRoom(g.number)}>
                    {t("dmAttention.room", { n: g.number })}
                  </button>
                  <Pill tone="accent">{t(`guestRequestKind.${g.kind}` as TKey)}</Pill>
                  <Pill tone={g.status === "RECEIVED" ? "warning" : "info"}>{t(`guestRequestStatus.${g.status}` as TKey)}</Pill>
                  <span className="text-label text-text-muted">
                    {t("dmAttention.since", { time: fmt.time(g.createdAt) })}
                    {g.assignedTo && ` · ${t("guestRequestsPage.assignedTo", { name: g.assignedTo.name })}`}
                  </span>
                  <span className="ms-auto flex flex-wrap gap-2">
                    {(g.assignedTo?.id !== currentUserId || g.status === "RECEIVED") && (
                      <Button variant="secondary" icon="user" disabled={busy === g.id} onClick={() => void patch(g.id, { assignedToId: currentUserId, status: "IN_PROGRESS" })}>
                        {t("guestRequestsPage.take")}
                      </Button>
                    )}
                    <Button variant="secondary" icon="chevron-right" disabled={busy === g.id || !data.forwardTargets?.length} aria-expanded={forwarding?.id === g.id}
                      onClick={() => setForwarding(forwarding?.id === g.id ? null : { id: g.id, to: g.suggested?.[0] ?? data.forwardTargets[0]?.id ?? "" })}>
                      {t("dmAttention.forward")}
                    </Button>
                    <Button variant="secondary" icon="check" disabled={busy === g.id} onClick={() => void patch(g.id, { status: "DONE" })}>
                      {t("guestRequestsPage.done")}
                    </Button>
                  </span>
                  {forwarding?.id === g.id && (
                    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end" data-testid="dm-forward">
                      <div className="min-w-0 flex-1">
                        <GlassSelect
                          label={t("dmAttention.forwardTo")}
                          value={forwarding.to}
                          onChange={(to) => setForwarding({ id: g.id, to })}
                          options={forwardOptions(g.suggested ?? [])}
                        />
                      </div>
                      <Button icon="chevron-right" disabled={!forwarding.to || busy === g.id}
                        onClick={() => void patch(g.id, { assignedToId: forwarding.to }).then(() => setForwarding(null))}>
                        {t("dmAttention.forwardSend")}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {room && <LiveRoomModal roomRef={room} onClose={() => setRoom(null)} onChanged={onChanged} />}
    </GlassCard>
  );
}
