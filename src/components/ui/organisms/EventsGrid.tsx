"use client";

import { memo } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { EventCard } from "@/components/ui/molecules";

export const EventsGrid = memo(function EventsGrid({ events }: { events: GammaEvent[] }) {
  if (!events.length) {
    return (
      <div className="rounded-xl border border-border bg-neutral-0 p-6 text-[14px] text-text-secondary">
        No markets found.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
});

