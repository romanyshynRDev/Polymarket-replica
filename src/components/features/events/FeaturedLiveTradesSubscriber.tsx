"use client";

import { useMemo } from "react";

import { useLiveClobSocket } from "@/hooks/useLiveClobSocket";
import type { ClobSubscription } from "@/hooks/useLiveClobSocket";
import { parseJsonArrayString } from "@/lib/utils/format";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";

/**
 * Max events we eagerly stream trades for.
 *
 * Every subscription is a CLOB market-channel slot, so keep the cap small
 * (the grid is visible to every visitor and we don't want to slam the
 * socket with dozens of tokens). Users deep-linking into an event still
 * get their own socket via `LivePriceSubscriber`.
 */
const DEFAULT_MAX_EVENTS = 3;

type Props = {
  events: GammaEvent[];
  /** How many of the passed events to actually subscribe to, in order. */
  maxEvents?: number;
};

/**
 * Grid-level island that opens a single CLOB socket for the top N events
 * and streams their live trades into `recentTradesByMarketIdAtom`.
 *
 * Purposely subscribes only to each event's *primary* outcome token:
 * - `last_trade_price` comes with a `side` (BUY/SELL), so we can still
 *   animate both directions from a single token feed.
 * - This keeps the active subscription count at `maxEvents` instead of
 *   `maxEvents * outcomes_per_market`, which matters on busy grids.
 *
 * Renders nothing — animations are consumed by `<TradeBubbleOverlay />`
 * rendered inside each featured card.
 */
export function FeaturedLiveTradesSubscriber({
  events,
  maxEvents = DEFAULT_MAX_EVENTS,
}: Props) {
  const subscriptions = useMemo(
    () => buildFeaturedSubscriptions(events.slice(0, maxEvents)),
    [events, maxEvents]
  );

  useLiveClobSocket(subscriptions);

  return null;
}

function buildFeaturedSubscriptions(events: GammaEvent[]): ClobSubscription[] {
  const subs: ClobSubscription[] = [];
  for (const event of events) {
    const primary: GammaMarket | undefined = event.markets?.[0];
    if (!primary?.clobTokenIds) continue;

    const tokenIds = parseJsonArrayString(primary.clobTokenIds).map(String);
    const outcomes = parseJsonArrayString(primary.outcomes).map(String);
    const outcomeCount = outcomes.length;

    const assetId = tokenIds[0];
    if (!assetId || outcomeCount === 0) continue;

    subs.push({
      assetId,
      marketId: primary.id,
      outcomeIndex: 0,
      outcomeCount,
    });
  }
  return subs;
}
