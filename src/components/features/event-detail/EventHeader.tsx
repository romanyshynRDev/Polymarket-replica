"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type { GammaEvent } from "@/state/types/polymarket";
import { formatCompactUsd } from "@/lib/utils/format";

function formatEndDate(endDate?: string) {
  if (!endDate) return null;
  const d = new Date(endDate);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const SCROLL_COMPACT_PX = 48;
/** Matches site nav + category bar offset used by `#trade-widget`. */
const STICKY_TOP = "116px";

/**
 * Event title + meta, with a Polymarket-style compact sticky bar after scroll:
 * title shrinks slightly and stays pinned under the global header.
 */
export function EventHeader({ event }: { event: GammaEvent }) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > SCROLL_COMPACT_PX);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const marketEndDates = (event.markets ?? [])
    .map((m) => (m.endDate ? new Date(m.endDate).getTime() : 0))
    .filter((t) => t > 0);
  const deadlineTs = marketEndDates.length ? Math.max(...marketEndDates) : 0;
  const deadline = deadlineTs ? formatEndDate(new Date(deadlineTs).toISOString()) : null;

  const tag = event.tags?.[0]?.label;

  return (
    <header
      className={[
        "sticky z-20 -mx-4 border-b px-4 transition-[padding,background-color,border-color,box-shadow] duration-200 lg:mx-0 lg:px-0",
        compact
          ? "border-border bg-background/95 py-2 shadow-sm backdrop-blur-sm supports-backdrop-filter:bg-background/85"
          : "border-transparent py-0 pb-4",
      ].join(" ")}
      style={{ top: STICKY_TOP }}
    >
      <div className={`flex items-center gap-3 sm:gap-4 ${compact ? "items-center" : "items-start"}`}>
        <div
          className={[
            "relative shrink-0 overflow-hidden rounded-md bg-neutral-50 transition-[width,height] duration-200",
            compact ? "h-9 w-9" : "h-14 w-14",
          ].join(" ")}
        >
          {event.icon ? (
            <Image
              src={event.icon}
              alt=""
              fill
              sizes={compact ? "36px" : "56px"}
              className="object-cover"
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <h1
            className={[
              "leading-tight text-text-primary transition-[font-size] duration-200",
              compact ? "text-[17px] sm:text-[18px]" : "text-[22px] sm:text-[26px]",
            ].join(" ")}
            style={{ fontWeight: 600 }}
          >
            {event.title}
          </h1>

          <div
            className={[
              "flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-secondary transition-opacity duration-200",
              compact ? "pointer-events-none mt-0 max-h-0 overflow-hidden opacity-0" : "mt-1 opacity-100",
            ].join(" ")}
            aria-hidden={compact}
          >
            <span>
              <span className="uppercase">{formatCompactUsd(event.volume)} </span>Vol.
            </span>
            {deadline ? (
              <>
                <span className="opacity-50">·</span>
                <span>{deadline}</span>
              </>
            ) : null}
            {tag ? (
              <>
                <span className="opacity-50">·</span>
                <span>{tag}</span>
              </>
            ) : null}
          </div>
        </div>

        <div
          className={[
            "hidden shrink-0 items-center gap-2 sm:flex",
            compact ? "self-center" : "self-start pt-0.5",
          ].join(" ")}
        >
          <button
            type="button"
            aria-label="Share event"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition hover:bg-neutral-50 hover:text-text-primary"
          >
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden>
              <path
                d="M13.5 6a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM4.5 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM13.5 16.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM6.45 10.125l5.1 2.775M11.55 5.1 6.45 7.875"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Add to favorites"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition hover:bg-neutral-50 hover:text-text-primary"
          >
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden>
              <path
                d="m14.25 15.75-5.25-3-5.25 3V4.5a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v11.25Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
