import Image from "next/image";
import type { GammaEvent } from "@/state/types/polymarket";
import { formatCompactUsd } from "@/lib/utils/format";

function formatEndDate(endDate?: string) {
  if (!endDate) return null;
  const d = new Date(endDate);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * Presentational event header: icon + title + meta row (volume, deadline,
 * primary tag). Pure server component — no client JS needed here.
 */
export function EventHeader({ event }: { event: GammaEvent }) {
  // Event-level deadline is not in Gamma directly; fall back to the latest
  // market endDate (most events share a single deadline across markets).
  const marketEndDates = (event.markets ?? [])
    .map((m) => (m.endDate ? new Date(m.endDate).getTime() : 0))
    .filter((t) => t > 0);
  const deadlineTs = marketEndDates.length ? Math.max(...marketEndDates) : 0;
  const deadline = deadlineTs ? formatEndDate(new Date(deadlineTs).toISOString()) : null;

  const tag = event.tags?.[0]?.label;

  return (
    <header className="flex items-start gap-4">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-neutral-50">
        {event.icon ? (
          <Image
            src={event.icon}
            alt={`${event.title} icon`}
            fill
            sizes="56px"
            className="object-cover"
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <h1
          className="text-[22px] leading-tight text-text-primary sm:text-[26px]"
          style={{ fontWeight: 600 }}
        >
          {event.title}
        </h1>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-secondary">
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

      <div className="hidden shrink-0 items-center gap-2 sm:flex">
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
    </header>
  );
}
