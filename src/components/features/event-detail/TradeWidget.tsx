"use client";

import Image from "next/image";
import Link from "next/link";
import { useAtomValue } from "jotai";
import { useMemo, useState } from "react";

import { formatPercent } from "@/lib/utils/format";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";
import type { GammaEvent, GammaMarket, Outcome } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";

/**
 * Desktop-only sticky trade rail (Polymarket `#trade-widget`).
 * Uses live price atoms when `LivePriceSubscriber` is mounted; buy actions
 * deep-link into this event with `outcomeIndex` (same as grid cards).
 */
export function TradeWidget({ event }: { event: GammaEvent }) {
  const markets = event.markets ?? [];
  const [marketId, setMarketId] = useState(markets[0]?.id ?? "");
  const market = useMemo(
    () => markets.find((m) => m.id === marketId) ?? markets[0],
    [markets, marketId]
  );

  if (!market) {
    return (
      <div className="rounded-xl border border-border bg-neutral-0 p-4 text-[13px] text-text-secondary dark:bg-neutral-50">
        No tradeable market for this event.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-neutral-0 p-4 shadow-sm shadow-black/4 dark:bg-neutral-50">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold leading-tight text-text-primary">Trade</h2>
      </div>

      {markets.length > 1 ? (
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-medium text-text-secondary">Market</span>
          <select
            value={market.id}
            onChange={(e) => setMarketId(e.target.value)}
            className="h-10 w-full rounded-md border border-neutral-200 bg-input-filled-bg px-3 text-[13px] font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            {markets.map((m) => (
              <option key={m.id} value={m.id}>
                {m.question.length > 72 ? `${m.question.slice(0, 72)}…` : m.question}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <TradeWidgetMarket slug={event.slug} market={market} multiMarket={markets.length > 1} />
    </div>
  );
}

function TradeWidgetMarket({
  slug,
  market,
  multiMarket,
}: {
  slug: string;
  market: GammaMarket;
  multiMarket: boolean;
}) {
  const live = useAtomValue(livePriceByMarketIdAtom(market.id));

  const outcomes: Outcome[] = useMemo(() => {
    const parsed = parseOutcomes(market);
    if (!live) return parsed;
    return parsed.map((o, idx) => {
      const p = live.outcomePrices[idx];
      return Number.isFinite(p) ? { ...o, price: p } : o;
    });
  }, [market, live]);

  const yes = outcomes.find((o) => o.name === "Yes");
  const no = outcomes.find((o) => o.name === "No");
  const isBinaryYesNo = !!(yes && no && outcomes.length === 2);

  const headline = market.question.replace(/\?$/, "");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        {market.icon ? (
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-neutral-50">
            <Image src={market.icon} alt="" fill sizes="40px" className="object-cover" />
          </div>
        ) : null}
        <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-text-primary">{headline}</p>
      </div>

      <div>
        <span className="mb-1.5 block text-[12px] font-medium text-text-secondary">Amount</span>
        <div
          className="flex h-11 w-full items-center rounded-md border border-neutral-200 bg-neutral-25 px-3 text-[14px] text-text-tertiary dark:bg-neutral-100"
          aria-readonly
        >
          $0
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-text-tertiary">
          Order placement is not wired in this UI — use Buy links to open the outcome on this page.
        </p>
      </div>

      {isBinaryYesNo ? (
        <BinaryTradeActions
          slug={slug}
          marketId={market.id}
          multiMarket={multiMarket}
          yesPrice={yes!.price}
          noPrice={no!.price}
        />
      ) : (
        <MultiOutcomeTradeActions slug={slug} marketId={market.id} multiMarket={multiMarket} outcomes={outcomes} />
      )}
    </div>
  );
}

function tradeHref(slug: string, outcomeIndex: number, marketId: string, multiMarket: boolean) {
  const q = new URLSearchParams({ outcomeIndex: String(outcomeIndex) });
  if (multiMarket) q.set("market", marketId);
  return `/event/${slug}?${q.toString()}`;
}

function BinaryTradeActions({
  slug,
  marketId,
  multiMarket,
  yesPrice,
  noPrice,
}: {
  slug: string;
  marketId: string;
  multiMarket: boolean;
  yesPrice: number;
  noPrice: number;
}) {
  const yesCents = Math.round(yesPrice * 100);
  const noCents = Math.round(noPrice * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-[12px] text-text-secondary">
        <span>Yes</span>
        <span className="text-[18px] font-semibold tabular-nums text-text-primary">{formatPercent(yesPrice)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={tradeHref(slug, 0, marketId, multiMarket)}
          className="inline-flex h-11 items-center justify-center gap-1 rounded-md bg-green-600 px-3 text-[13px] font-semibold text-white transition hover:bg-green-700"
        >
          Buy Yes <span className="tabular-nums opacity-90">{yesCents}¢</span>
        </Link>
        <Link
          href={tradeHref(slug, 1, marketId, multiMarket)}
          className="inline-flex h-11 items-center justify-center gap-1 rounded-md bg-red-500/12 px-3 text-[13px] font-semibold text-red-600 transition hover:bg-red-500 hover:text-white dark:text-red-500"
        >
          Buy No <span className="tabular-nums opacity-90">{noCents}¢</span>
        </Link>
      </div>
    </div>
  );
}

function MultiOutcomeTradeActions({
  slug,
  marketId,
  multiMarket,
  outcomes,
}: {
  slug: string;
  marketId: string;
  multiMarket: boolean;
  outcomes: Outcome[];
}) {
  return (
    <ul className="flex max-h-[280px] flex-col gap-2 overflow-y-auto pr-1">
      {outcomes.map((o, idx) => {
        const cents = Math.round(o.price * 100);
        return (
          <li key={`${o.name}-${idx}`}>
            <Link
              href={tradeHref(slug, idx, marketId, multiMarket)}
              className="flex items-center justify-between gap-2 rounded-md border border-neutral-100 bg-neutral-25 px-3 py-2.5 text-[13px] transition hover:border-neutral-200 hover:bg-neutral-50 dark:bg-neutral-100"
            >
              <span className="min-w-0 truncate font-medium text-text-primary">{o.name}</span>
              <span className="shrink-0 tabular-nums font-semibold text-text-secondary">
                {formatPercent(o.price)} · {cents}¢
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
