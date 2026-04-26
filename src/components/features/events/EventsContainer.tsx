"use client";

/**
 * Why is this in `features/` (and not `ui/`)?
 *
 * This component owns product/feature behavior:
 * - reads global category state (`selectedCategoryAtom`)
 * - fetches data from our app API (`/api/events`)
 * - caches results and coordinates loading UX (`useTransition`)
 *
 * The `ui/` layer should stay presentation-focused and reusable, so we keep
 * data fetching and state orchestration in the feature layer.
 */

import { useAtom } from "jotai";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { selectedCategoryAtom, type CategorySlug } from "@/state/atoms/categories";
import { pickHotFeaturedEvents } from "@/lib/events/live-grid-featured";
import { EventsGrid } from "./EventsGrid";
import { DevProfiler } from "@/components/dev/DevProfiler";
import { FeaturedLiveTradesSubscriber } from "./FeaturedLiveTradesSubscriber";

/**
 * How many hottest eligible binary cards get live trade bubbles + WS — keep
 * in sync with `EventsGrid`'s `featuredCount` and `FeaturedLiveTradesSubscriber`.
 */
const FEATURED_COUNT = 3;

async function fetchEventsByTag(slug: string): Promise<GammaEvent[]> {
  const url = new URL("/api/events", window.location.origin);
  url.searchParams.set("tag_slug", slug);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return [];
  return res.json();
}

type Props = {
  initialEvents: GammaEvent[];
};

export function EventsContainer({ initialEvents }: Props) {
  const [category] = useAtom(selectedCategoryAtom);
  const [isPending, startTransition] = useTransition();
  const [cache, setCache] = useState<Map<CategorySlug, GammaEvent[]>>(() => new Map());

  const events = category === null ? initialEvents : (cache.get(category) ?? []);

  const hotFeatured = useMemo(() => pickHotFeaturedEvents(events, FEATURED_COUNT), [events]);
  const hotFeaturedIds = useMemo(() => new Set(hotFeatured.map((e) => e.id)), [hotFeatured]);

  useEffect(() => {
    // `category` is an external input (Jotai atom). Effects are appropriate for:
    // - fetching missing data
    // - updating our local cache
    if (category === null) return;
    if (cache.has(category)) return;

    startTransition(async () => {
      const data = await fetchEventsByTag(category);
      setCache((prev) => {
        const next = new Map(prev);
        next.set(category, data);
        return next;
      });
    });
  }, [category, cache, startTransition]);

  return (
    <DevProfiler id="EventsContainer">
      <div className="relative">
        {isPending && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-500" />
          </div>
        )}
        <DevProfiler id="EventsGrid">
          <EventsGrid
            events={events}
            featuredCount={FEATURED_COUNT}
            featuredEventIds={hotFeaturedIds}
          />
        </DevProfiler>
        {/*
          Opens one CLOB socket for the hottest eligible markets so overlays
          match real trade flow. Mounted last — the grid above is already
          painted by the time this hook runs, so there's no visible delay.
        */}
        <FeaturedLiveTradesSubscriber
          events={events}
          maxEvents={FEATURED_COUNT}
          streamEvents={hotFeatured}
        />
      </div>
    </DevProfiler>
  );
}

