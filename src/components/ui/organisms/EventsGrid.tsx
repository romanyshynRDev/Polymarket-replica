"use client";

import { memo } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { EventCard } from "@/components/ui/molecules";

type Props = {
  events: GammaEvent[];
  /**
   * Number of leading cards flagged as "featured" — they opt into extras
   * like live trade-bubble animations. Keep small: each featured card
   * implies an active CLOB websocket subscription.
   */
  featuredCount?: number;
  /**
   * When non-empty, only these event ids are featured (e.g. hottest by volume).
   * When empty/omitted, the first `featuredCount` rows in grid order are featured.
   */
  featuredEventIds?: Set<string>;
  /** Override grid column classes (default matches `/events` density). */
  gridClassName?: string;
};

const DEFAULT_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export const EventsGrid = memo(function EventsGrid({
  events,
  featuredCount = 3,
  featuredEventIds,
  gridClassName,
}: Props) {
  if (!events.length) {
    return (
      <div className="rounded-xl border border-border bg-neutral-0 p-6 text-[14px] text-text-secondary">
        No markets found.
      </div>
    );
  }

  const isFeatured = (eventId: string, index: number) =>
    featuredEventIds && featuredEventIds.size > 0 ? featuredEventIds.has(eventId) : index < featuredCount;

  return (
    <div className={gridClassName ?? DEFAULT_GRID}>
      {events.map((event, i) => (
        <EventCard key={event.id} event={event} featured={isFeatured(event.id, i)} />
      ))}
    </div>
  );
});

