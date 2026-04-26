"use client";

import { useEffect, useMemo, useState } from "react";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";
import { HomeFeaturedMarketCard } from "./HomeFeaturedMarketCard";

type Item = { event: GammaEvent | null; market: GammaMarket | null };

export function HomeFeaturedCarousel({ items }: { items: Item[] }) {
  const slides = useMemo(() => items.filter((x) => x.event || x.market), [items]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (idx >= slides.length) setIdx(0);
  }, [idx, slides.length]);

  const active = slides[idx] ?? { event: null, market: null };
  const labels = useMemo(() => slides.map((s) => s.event?.title ?? s.market?.question ?? "Market"), [slides]);

  return (
    <section
      className="group/carousel hidden min-w-0 flex-1 flex-col gap-4 lg:flex"
      aria-label="Featured markets carousel"
    >
      <h2 className="sr-only">Featured markets</h2>

      <HomeFeaturedMarketCard event={active.event} market={active.market} />

      {slides.length > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {slides.map((_, i) => {
              const isActive = i === idx;
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to featured market ${i + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => setIdx(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    isActive
                      ? "w-6 bg-text-primary/70"
                      : "w-1.5 bg-text-tertiary/40 hover:bg-text-tertiary/60"
                  }`}
                />
              );
            })}
          </div>

          {/* Fix #1: user can click a pill to switch event */}
          <div className="no-scrollbar flex max-w-[70%] items-center justify-end gap-2 overflow-x-auto">
            {labels.map((label, i) => {
              const isActive = i === idx;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`inline-flex shrink-0 items-center justify-center rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    isActive
                      ? "bg-neutral-50 text-text-primary dark:bg-neutral-100/20"
                      : "bg-transparent text-text-tertiary hover:bg-neutral-50 hover:text-text-secondary dark:hover:bg-neutral-100/20"
                  }`}
                >
                  <span className="max-w-[240px] truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}

