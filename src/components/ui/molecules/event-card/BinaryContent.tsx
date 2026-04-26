"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { GammaEvent } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { ProbabilityArc } from "./ProbabilityArc";
import { CardFooter } from "./CardFooter";
import { TradeBubbleOverlay } from "@/components/ui/molecules/TradeBubbleOverlay";

export function BinaryContent({
  event,
  featured = false,
}: {
  event: GammaEvent;
  featured?: boolean;
}) {
  const market = event.markets?.[0];
  const outcomes = market ? parseOutcomes(market) : [];
  const first = outcomes[0];
  const second = outcomes[1];

  const firstName = first?.name ?? "Yes";
  const secondName = second?.name ?? "No";
  const firstPrice = first?.price ?? 0.5;

  const isUpDown = firstName.toLowerCase() === "up" || secondName.toLowerCase() === "down";
  const pathname = usePathname();
  const onCryptoPage = pathname?.startsWith("/crypto") ?? false;
  /** Home + `/events` grids: first rows get WS trade bubbles — match footer with same LIVE chrome. */
  const onMarketsGridPage = pathname === "/" || pathname === "/events";

  const isLiveFromTags =
    event.tags?.some((t) => {
      const blob = `${t.slug ?? ""} ${t.label ?? ""}`.toLowerCase();
      return [
        "live",
        "btc-5-min",
        "5-minute",
        "5m",
        "15m",
        "1h",
        "4h",
        "hourly",
        "4hour",
        "up-or-down",
      ].some((k) => blob.includes(k));
    }) ?? false;

  /** Polymarket shows LIVE on short-window Up/Down crypto; tags often omit "live". */
  const isLive =
    isLiveFromTags ||
    (onCryptoPage && isUpDown) ||
    (onMarketsGridPage && featured);

  const arcColor = firstPrice >= 0.5 ? "var(--color-green-600)" : "var(--color-red-500)";
  const arcLabel = isUpDown ? firstName : "chance";

  return (
    <>
      <div className="relative flex w-full items-start gap-2 px-3 h-[42px]">
        <div className="relative h-[38px] w-[38px] min-w-[38px] overflow-hidden rounded-sm">
          {event.icon ? (
            <Image src={event.icon} alt={`${event.title} card icon`} fill sizes="38px" className="rounded-sm object-cover" />
          ) : (
            <div className="h-full w-full bg-neutral-50" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 cursor-default justify-between gap-4">
          <div className="relative z-10 min-w-0 w-full flex-1">
            <Link
              href={`/event/${event.slug}`}
              className="group relative flex h-fit w-full cursor-pointer"
            >
              <div className="flex min-h-[36px] flex-col justify-center">
                <h3
                  className="line-clamp-3 min-w-0 w-fit text-pretty text-[14px] leading-[1.35] text-text-primary decoration-2 group-hover:underline"
                  style={{ fontWeight: 590 }}
                >
                  {event.title}
                </h3>
              </div>
            </Link>
          </div>
          <div className="shrink-0">
            <div className="flex items-start justify-end bg-transparent">
              <ProbabilityArc probability={firstPrice} color={arcColor} label={arcLabel} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-end gap-1.5 px-3 pb-2">
        <div className="relative z-10 flex h-[62px] items-end justify-between gap-2">
          <Link
            href={`/event/${event.slug}?outcomeIndex=0`}
            className="group relative z-10 inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-sm bg-green-500/15 px-2 py-2 text-[14px] font-semibold text-green-600 transition duration-150 hover:bg-green-600 hover:text-white"
          >
            <p className="truncate text-[14px] font-semibold">{firstName}</p>
          </Link>
          <Link
            href={`/event/${event.slug}?outcomeIndex=1`}
            className="group relative z-10 inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-sm bg-red-500/9 px-2 py-2 text-[14px] font-semibold text-red-500 transition duration-150 hover:bg-red-500 hover:text-white"
          >
            <p className="truncate text-[14px] font-semibold">{secondName}</p>
          </Link>
          {featured && market ? (
            // Above buttons (pointer-events none) so +$ / −$ bubbles read clearly.
            <TradeBubbleOverlay marketId={market.id} className="z-20" />
          ) : null}
        </div>
        <CardFooter event={event} variant={isLive ? "live" : "default"} />
      </div>
    </>
  );
}

