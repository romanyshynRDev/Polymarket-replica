"use client";

import Image from "next/image";
import Link from "next/link";
import type { GammaEvent } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { ProbabilityArc } from "./ProbabilityArc";
import { CardFooter } from "./CardFooter";

export function BinaryContent({ event }: { event: GammaEvent }) {
  const market = event.markets?.[0];
  const outcomes = market ? parseOutcomes(market) : [];
  const first = outcomes[0];
  const second = outcomes[1];

  const firstName = first?.name ?? "Yes";
  const secondName = second?.name ?? "No";
  const firstPrice = first?.price ?? 0.5;

  const isUpDown = firstName.toLowerCase() === "up" || secondName.toLowerCase() === "down";
  const isLive = event.tags?.some((t) =>
    ["live", "btc-5-min", "5-minute"].some((k) => t.slug?.toLowerCase().includes(k))
  );

  const arcColor = firstPrice >= 0.5
    ? "var(--color-green-600)"
    : "var(--color-red-500)";
  const arcLabel = isUpDown ? firstName : "chance";

  return (
    <>
      {/* Header: icon + title + probability arc */}
      <div className="relative flex w-full items-start gap-2 px-3 h-[42px]">
        <div className="relative h-[38px] w-[38px] min-w-[38px] overflow-hidden rounded-sm">
          {event.icon ? (
            <Image src={event.icon} alt={`${event.title} card icon`} fill sizes="38px" className="rounded-sm object-cover" />
          ) : (
            <div className="h-full w-full bg-neutral-50" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 cursor-default justify-between gap-4">
          <div className="min-w-0 w-full flex-1">
            <Link href={`/events/${event.id}`} className="group relative flex h-fit w-full cursor-pointer">
              <div className="flex min-h-[36px] flex-col justify-center">
                <h3 className="line-clamp-3 min-w-0 w-fit text-pretty text-[14px] leading-[1.35] text-text-primary decoration-2 group-hover:underline" style={{ fontWeight: 590 }}>
                  {event.title}
                </h3>
              </div>
            </Link>
          </div>
          <div className="shrink-0">
            <div className="flex items-start justify-end bg-transparent">
              <ProbabilityArc
                probability={firstPrice}
                color={arcColor}
                label={arcLabel}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Full-width buttons + footer */}
      <div className="flex flex-col justify-end gap-1.5 px-3 pb-2">
        <div className="flex h-[62px] items-end justify-between gap-2">
          <Link
            href={`/events/${event.id}?outcomeIndex=0`}
            className="group inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-sm bg-green-500/15 px-2 py-2 text-[14px] font-semibold text-green-600 transition duration-150 hover:bg-green-600 hover:text-white"
          >
            <p className="truncate text-[14px] font-semibold">{firstName}</p>
          </Link>
          <Link
            href={`/events/${event.id}?outcomeIndex=1`}
            className="group inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-sm bg-red-500/9 px-2 py-2 text-[14px] font-semibold text-red-500 transition duration-150 hover:bg-red-500 hover:text-white"
          >
            <p className="truncate text-[14px] font-semibold">{secondName}</p>
          </Link>
        </div>
        <CardFooter event={event} variant={isLive ? "live" : "default"} />
      </div>
    </>
  );
}
