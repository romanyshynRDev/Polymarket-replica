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
import { useEffect, useState, useTransition } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { selectedCategoryAtom, type CategorySlug } from "@/state/atoms/categories";
import { EventsGrid } from "./EventsGrid";
import { DevProfiler } from "@/components/dev/DevProfiler";
import { FeaturedLiveTradesSubscriber } from "./FeaturedLiveTradesSubscriber";

/**
 * How many leading cards get the live "trade bubble" treatment — must stay
 * in sync with `EventsGrid`'s `featuredCount` prop so every subscribed
 * market actually has an overlay to render into.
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
          <EventsGrid events={events} featuredCount={FEATURED_COUNT} />
        </DevProfiler>
        {/*
          Opens one CLOB socket for the top N cards so their overlays get
          live trade bubbles. Mounted last — the grid above is already
          painted by the time this hook runs, so there's no visible delay.
        */}
        <FeaturedLiveTradesSubscriber events={events} maxEvents={FEATURED_COUNT} />
      </div>
    </DevProfiler>
  );
}

