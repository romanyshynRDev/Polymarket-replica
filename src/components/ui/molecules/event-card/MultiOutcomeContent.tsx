"use client";

import Image from "next/image";
import Link from "next/link";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { formatPercent } from "./format";
import { CardFooter } from "./CardFooter";

const MAX_VISIBLE_ROWS = 2;

type MarketRowData = {
  label: string;
  yesPrice: number;
  noPrice: number;
};

function getMarketRows(markets?: GammaMarket[]): MarketRowData[] {
  if (!markets?.length) return [];

  const rows: MarketRowData[] = [];

  for (const market of markets) {
    const outcomes = parseOutcomes(market);
    const yes = outcomes.find((o) => o.name === "Yes");
    const no = outcomes.find((o) => o.name === "No");

    if (yes && no && outcomes.length === 2) {
      rows.push({
        label: market.question.replace(/\?$/, ""),
        yesPrice: yes.price,
        noPrice: no.price,
      });
    } else {
      for (const outcome of outcomes) {
        rows.push({
          label: outcome.name,
          yesPrice: outcome.price,
          noPrice: 1 - outcome.price,
        });
      }
    }

    if (rows.length >= MAX_VISIBLE_ROWS) break;
  }

  return rows.slice(0, MAX_VISIBLE_ROWS);
}

function YesButton({ percent }: { percent: string }) {
  return (
    <span className="group/yes relative inline-flex h-[27px] w-10 cursor-pointer items-center justify-center rounded-xs bg-green-500/15 text-[13px] font-semibold text-green-600 transition duration-150 hover:bg-green-600 hover:text-white">
      <span className="absolute left-1/2 top-1/2 max-w-[36px] -translate-x-1/2 -translate-y-1/2 truncate text-[12px] opacity-100 transition group-hover/yes:opacity-0">
        Yes
      </span>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-[12px] opacity-0 transition group-hover/yes:opacity-100">
        {percent}
      </span>
    </span>
  );
}

function NoButton({ percent }: { percent: string }) {
  return (
    <span className="group/no relative inline-flex h-[27px] w-10 cursor-pointer items-center justify-center rounded-xs bg-red-500/9 text-[13px] font-semibold text-red-500 transition duration-150 hover:bg-red-500 hover:text-white">
      <span className="absolute left-1/2 top-1/2 max-w-[36px] -translate-x-1/2 -translate-y-1/2 truncate text-[12px] opacity-100 transition group-hover/no:opacity-0">
        No
      </span>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-[12px] opacity-0 transition group-hover/no:opacity-100">
        {percent}
      </span>
    </span>
  );
}

export function MultiOutcomeContent({ event }: { event: GammaEvent }) {
  const rows = getMarketRows(event.markets);

  return (
    <>
      <div className="relative flex w-full items-start gap-2 px-3">
        <div className="relative h-[38px] w-[38px] min-w-[38px] overflow-hidden rounded-sm">
          {event.icon ? (
            <Image src={event.icon} alt={`${event.title} card icon`} fill sizes="38px" className="rounded-sm object-cover" />
          ) : (
            <div className="h-full w-full bg-neutral-50" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 justify-between gap-4">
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
        </div>
      </div>

      <div className="flex flex-col justify-end gap-1.5 px-3 pb-2">
        <div className="relative mt-0.5 w-full pb-1">
          {rows.length > 0 ? (
            rows.map((row, i) => (
              <div key={i} className={i === 0 && rows.length > 1 ? "mb-2" : ""}>
                <div className="flex w-full shrink-0 items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <div className="min-w-0 text-[14px] text-text-primary" style={{ fontWeight: 440 }}>
                      <span className="group block min-w-0 cursor-pointer">
                        <p className="line-clamp-1 break-all group-hover:underline">{row.label}</p>
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <div className="flex items-center justify-end gap-1">
                      <p className="mr-1 cursor-pointer text-[15px] font-semibold text-text-primary">
                        {formatPercent(row.yesPrice)}
                      </p>
                      <YesButton percent={formatPercent(row.yesPrice)} />
                      <NoButton percent={formatPercent(row.noPrice)} />
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="flex min-h-[27px] items-center">
              <span className="text-[13px] text-text-tertiary">No outcomes</span>
            </div>
          )}
        </div>
        <CardFooter event={event} variant="default" />
      </div>
    </>
  );
}

