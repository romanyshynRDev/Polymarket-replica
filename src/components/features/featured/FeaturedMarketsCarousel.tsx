"use client";

import Link from "next/link";

export function FeaturedMarketsCarousel() {
  return (
    <section
      className="group/carousel hidden w-full flex-col gap-4 lg:flex"
      aria-label="Featured markets carousel"
    >
      <h2 className="sr-only">Featured markets</h2>

      <div className="h-fit overflow-hidden rounded-[18px] border border-blue-600/10 bg-surface-1 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)] shadow-blue-500/7 dark:border-border dark:shadow-none lg:relative lg:flex-1 lg:max-h-[500px] lg:min-h-[min(480px,60vh)] lg:h-auto">
        <div className="absolute inset-0 overflow-hidden" />

        <div className="relative flex flex-col gap-4 p-5 pb-4">
          <Link
            href="/events"
            className="text-[13px] font-medium text-text-secondary hover:text-text-primary"
          >
            Featured market
          </Link>

          <div className="text-[20px] font-semibold leading-[1.2] tracking-tight text-text-primary">
            This section mirrors Polymarket’s Featured carousel layout.
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-[12px] text-text-secondary">
            <span>$— Vol.</span>
            <span className="text-text-tertiary">Carousel UI placeholder (next step: wire real data)</span>
          </div>
        </div>
      </div>
    </section>
  );
}

