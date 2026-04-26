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
  /**
   * When set, stream trades for these events (same order, capped by `maxEvents`).
   * Omit to use the leading slice of `events` (legacy grid order).
   */
  streamEvents?: GammaEvent[];
};

/**
 * Grid-level island that opens a single CLOB socket for the top N events
 * and streams their live trades into `recentTradesByMarketIdAtom`.
 *
 * For each streamed event's first market with two CLOB tokens, subscribes
 * to **both** outcome assets so `last_trade_price` carries the correct
 * `outcomeIndex` into `recentTradesByMarketIdAtom` — `TradeBubbleOverlay`
 * can pin green `+$` / red `-$` bubbles over the left vs right buttons.
 * Single-token markets still subscribe once.
 *
 * Renders nothing — animations are consumed by `<TradeBubbleOverlay />`
 * rendered inside each featured card.
 */
export function FeaturedLiveTradesSubscriber({
  events,
  maxEvents = DEFAULT_MAX_EVENTS,
  streamEvents,
}: Props) {
  const subscriptions = useMemo(() => {
    const list =
      streamEvents && streamEvents.length > 0
        ? streamEvents.slice(0, maxEvents)
        : events.slice(0, maxEvents);
    return buildFeaturedSubscriptions(list);
  }, [events, maxEvents, streamEvents]);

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

    if (outcomeCount >= 2 && tokenIds[0] && tokenIds[1]) {
      subs.push({
        assetId: tokenIds[0],
        marketId: primary.id,
        outcomeIndex: 0,
        outcomeCount,
      });
      subs.push({
        assetId: tokenIds[1],
        marketId: primary.id,
        outcomeIndex: 1,
        outcomeCount,
      });
      continue;
    }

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
