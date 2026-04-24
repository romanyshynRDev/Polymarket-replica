"use client";

import { useAtom } from "jotai";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { selectedCategoryAtom, type CategorySlug } from "@/state/atoms/categories";
import { EventsGrid } from "./EventsGrid";
import { DevProfiler } from "@/components/dev/DevProfiler";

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
  const [events, setEvents] = useState<GammaEvent[]>(initialEvents);
  const [isPending, startTransition] = useTransition();
  const cacheRef = useRef<Map<CategorySlug, GammaEvent[]>>(new Map());

  cacheRef.current.set(null, initialEvents);

  const loadCategory = useCallback(
    (slug: CategorySlug) => {
      if (slug === null) {
        setEvents(initialEvents);
        return;
      }

      const cached = cacheRef.current.get(slug);
      if (cached) {
        setEvents(cached);
        return;
      }

      startTransition(async () => {
        const data = await fetchEventsByTag(slug);
        cacheRef.current.set(slug, data);
        setEvents(data);
      });
    },
    [initialEvents]
  );

  useEffect(() => {
    loadCategory(category);
  }, [category, loadCategory]);

  return (
    <DevProfiler id="EventsContainer">
      <div className="relative">
      {isPending && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-500" />
        </div>
      )}
        <DevProfiler id="EventsGrid">
          <EventsGrid events={events} />
        </DevProfiler>
      </div>
    </DevProfiler>
  );
}
