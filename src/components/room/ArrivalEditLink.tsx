"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { Glyph } from "@/components/ui";
import { cx, FOCUS_RING } from "@/components/ui/primitives";
import type { RoomDetail } from "@/lib/rooms/roomDetail";

/**
 * F11 (V3-A1-04): Sprung aus dem Zimmerfenster in den Anreise-Editor (`/front-office?arrival=<id>`, derselbe Editor wie Front Office).
 * Nur wenn das Zimmer eine erwartete Anreise hat und die Rolle sie bearbeiten darf (Front Office/Duty Manager, Server prüft erneut).
 */
export function ArrivalEditLink({ room, glass }: { room: Pick<RoomDetail, "arrivalId" | "canEditArrival">; glass?: boolean }) {
  const { t } = useLocale();
  if (!room.arrivalId || !room.canEditArrival) return null;
  return (
    <Link
      href={`/front-office?arrival=${encodeURIComponent(room.arrivalId)}`}
      data-testid="edit-arrival-link"
      className={cx(
        glass
          ? "press glass-fill text-body-16 inline-flex min-h-(--size-touch-min) items-center gap-2 rounded-pill border border-border-subtle px-4 text-text-primary"
          : "inline-flex min-h-11 items-center gap-2 rounded-(--glass-radius-sm) border border-border-subtle px-3 text-sm",
        FOCUS_RING,
      )}
    >
      <Glyph name="log-in" size={18} />
      {t("roomEdit.editArrival")}
    </Link>
  );
}
