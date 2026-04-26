"use client";

import Image from "next/image";
import { useAtom, useAtomValue } from "jotai";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import type { GammaEvent, GammaMarket, Outcome } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { formatCompactUsd, formatPercent } from "@/lib/utils/format";
import { expandedMarketIdAtom } from "@/state/atoms/event-detail";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";

/**
 * Polymarket-style outcomes list.
 *
 * Each market renders as a compact row:
 *
 *   [icon] [question]                    [Buy Yes  NN¢] [Buy No  MM¢]
 *          $X Vol.
 *
 * Only the first row of a market carries the expand chevron; clicking it
 * reveals a simple detail block (volume, end date, market rules prose).
 * Binary markets are a single row. Multi-outcome markets show every outcome
 * as its own row so that each bucket's chance + buy controls are visible.
 */
export function OutcomesAccordion({ event }: { event: GammaEvent }) {
  const markets = event.markets ?? [];

  // Multi-outcome events sometimes ship with each "outcome" as its own market
  // (e.g. Fed rate buckets). For binary markets we show the question; for
  // non-binary we fall back to the market question per row — same as PM.
  const totalCount = useMemo(() => {
    return markets.reduce((acc, m) => {
      const o = parseOutcomes(m);
      // A binary Yes/No market contributes a single row, otherwise N.
      const isBinary =
        o.length === 2 && o.some((x) => x.name === "Yes") && o.some((x) => x.name === "No");
      return acc + (isBinary ? 1 : o.length);
    }, 0);
  }, [markets]);

  return (
    <section className="mt-6" aria-label="Outcomes">
      <div className="flex items-center justify-between pb-2">
        <h2 className="text-[13px] uppercase tracking-wide text-text-tertiary">
          Outcomes {totalCount ? `· ${totalCount}` : ""}
        </h2>
        <span className="text-[13px] text-text-tertiary">% Chance</span>
      </div>

      <div className="overflow-hidden rounded-lg bg-neutral-0 shadow-sm shadow-black/4 dark:bg-neutral-50">
        {markets.length === 0 ? (
          <div className="p-6 text-center text-[14px] text-text-tertiary">
            No markets available for this event.
          </div>
        ) : (
          markets.map((market) => <MarketAccordionRow key={market.id} market={market} />)
        )}
      </div>
    </section>
  );
}

const MarketAccordionRow = memo(function MarketAccordionRow({
  market,
}: {
  market: GammaMarket;
}) {
  const [expandedId, setExpandedId] = useAtom(expandedMarketIdAtom);
  const live = useAtomValue(livePriceByMarketIdAtom(market.id));

  // Merge the SSR-parsed outcomes with the latest live-price snapshot, if
  // any. Preserves outcome names (live payloads only carry prices) so we
  // don't lose the UI labels between polls.
  const outcomes: Outcome[] = useMemo(() => {
    const parsed = parseOutcomes(market);
    if (!live) return parsed;
    return parsed.map((o, idx) => {
      const livePrice = live.outcomePrices[idx];
      return Number.isFinite(livePrice) ? { ...o, price: livePrice } : o;
    });
  }, [market, live]);

  const yes = outcomes.find((o) => o.name === "Yes");
  const no = outcomes.find((o) => o.name === "No");
  const isBinary = !!(yes && no && outcomes.length === 2);

  // For binary markets we render a single row labeled with the market question.
  // For non-binary markets each outcome becomes a row whose label is the
  // outcome name (PM uses e.g. "180-199", "200-219" for Fed rate buckets).
  const rows = isBinary
    ? [
        {
          label: market.question.replace(/\?$/, ""),
          yesPrice: yes!.price,
          noPrice: no!.price,
          showIcon: true,
        },
      ]
    : outcomes.map((o, idx) => ({
        label: o.name,
        yesPrice: o.price,
        noPrice: 1 - o.price,
        // Only the first outcome row shows the market icon — mirrors PM.
        showIcon: idx === 0,
      }));

  const isExpanded = expandedId === market.id;
  const volume = typeof market.volume === "number" ? market.volume : undefined;

  return (
    <div className="border-t border-border first:border-t-0">
      {rows.map((row, i) => {
        const isPrimaryRow = i === 0;
        return (
          <OutcomeRow
            key={`${market.id}-${i}`}
            label={row.label}
            icon={row.showIcon ? market.icon : undefined}
            yesPrice={row.yesPrice}
            noPrice={row.noPrice}
            volume={isPrimaryRow ? volume : undefined}
            isExpanded={isPrimaryRow && isExpanded}
            onToggle={
              isPrimaryRow ? () => setExpandedId(isExpanded ? null : market.id) : undefined
            }
            showRowDivider={i > 0}
          />
        );
      })}

      {isExpanded ? <ExpandedDetails market={market} /> : null}
    </div>
  );
});

type OutcomeRowProps = {
  label: string;
  icon?: string;
  yesPrice: number;
  noPrice: number;
  volume?: number;
  isExpanded: boolean;
  onToggle?: () => void;
  /** When several outcomes share one market, draw a divider above this row. */
  showRowDivider?: boolean;
};

function OutcomeRow({
  label,
  icon,
  yesPrice,
  noPrice,
  volume,
  isExpanded,
  onToggle,
  showRowDivider = false,
}: OutcomeRowProps) {
  const yesCents = Math.round(yesPrice * 100);
  const noCents = Math.round(noPrice * 100);

  return (
    <div
      className={[
        "flex min-h-[52px] items-center gap-3 px-4 py-2.5 sm:gap-3",
        showRowDivider ? "border-t border-border" : "",
      ].join(" ")}
    >
      {/* Label + icon (toggle). Percent sits in its own column so Buy buttons stay aligned across rows. */}
      <button
        type="button"
        onClick={onToggle}
        disabled={!onToggle}
        aria-expanded={onToggle ? isExpanded : undefined}
        className="group flex min-h-0 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left disabled:cursor-default"
      >
        {icon ? (
          <div className="relative h-9 w-9 shrink-0 self-center overflow-hidden rounded-sm bg-neutral-50">
            <Image src={icon} alt="" fill sizes="36px" className="object-cover" />
          </div>
        ) : (
          <span className="h-9 w-9 shrink-0 self-center" aria-hidden />
        )}

        <div className="min-w-0 flex-1 self-center">
          <p
            className="truncate text-[15px] text-text-primary group-hover:underline"
            style={{ fontWeight: 540 }}
            title={label}
          >
            {label}
          </p>
          {typeof volume === "number" ? (
            <p className="mt-0.5 text-[12px] text-text-tertiary">
              {formatCompactUsd(volume)} Vol.
            </p>
          ) : null}
        </div>
      </button>

      <span
        className="hidden w-14 shrink-0 self-center text-right text-[20px] font-semibold tabular-nums text-text-primary sm:block"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {formatPercent(yesPrice)}
      </span>

      <div className="flex shrink-0 items-center gap-2 self-center">
        <BuyButton side="yes" cents={yesCents} />
        <BuyButton side="no" cents={noCents} />
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label={isExpanded ? "Collapse" : "Expand"}
            aria-expanded={isExpanded}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-md text-text-tertiary transition hover:bg-neutral-50 hover:text-text-primary sm:inline-flex"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden
              className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
            >
              <path
                d="m4 6 4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}

function BuyButton({ side, cents }: { side: "yes" | "no"; cents: number }) {
  const isYes = side === "yes";
  const flash = useCentsFlash(cents);

  return (
    <button
      type="button"
      className={[
        "group/btn inline-flex h-10 w-[118px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2 text-[13px] font-semibold transition duration-150",
        isYes
          ? "bg-green-500/12 text-green-700 hover:bg-green-500 hover:text-white dark:text-green-500"
          : "bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white dark:text-red-500",
      ].join(" ")}
    >
      <span>{isYes ? "Buy Yes" : "Buy No"}</span>
      <span
        className={[
          "tabular-nums transition-colors duration-500",
          flash === "up"
            ? "text-green-600"
            : flash === "down"
              ? "text-red-500"
              : "text-text-tertiary group-hover/btn:text-white/80",
        ].join(" ")}
      >
        {cents}¢
      </span>
    </button>
  );
}

/**
 * Returns "up" / "down" for ~600ms whenever the passed cents value changes,
 * then falls back to null. Used to briefly color the price after a live
 * update — same pattern Polymarket uses in their order book UI.
 */
function useCentsFlash(cents: number): "up" | "down" | null {
  const [state, setState] = useState<"up" | "down" | null>(null);
  const prev = useRef(cents);

  useEffect(() => {
    if (prev.current === cents) return;
    setState(cents > prev.current ? "up" : "down");
    prev.current = cents;

    const id = setTimeout(() => setState(null), 600);
    return () => clearTimeout(id);
  }, [cents]);

  return state;
}

function ExpandedDetails({ market }: { market: GammaMarket }) {
  const endDate = market.endDate
    ? new Date(market.endDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="border-t border-border bg-neutral-25 px-4 py-4 text-[13px] leading-relaxed text-text-secondary dark:bg-neutral-50">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-text-tertiary">
        {typeof market.volume === "number" ? (
          <span>{formatCompactUsd(market.volume)} Vol.</span>
        ) : null}
        {endDate ? (
          <>
            <span className="opacity-50">·</span>
            <span>Ends {endDate}</span>
          </>
        ) : null}
      </div>
      <p className="whitespace-pre-line">{market.question}</p>
    </div>
  );
}
