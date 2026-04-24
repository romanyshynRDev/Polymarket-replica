"use client";

import { useMemo } from "react";

import { useLiveClobSocket } from "@/hooks/useLiveClobSocket";
import type { ClobSubscription } from "@/hooks/useLiveClobSocket";
import { useLivePricePolling } from "@/hooks/useLivePricePolling";
import { parseJsonArrayString } from "@/lib/utils/format";
import type { GammaEvent } from "@/state/types/polymarket";

/**
 * Mount-once subscriber that keeps the detail page live.
 *
 * Two transports run side-by-side:
 *   1. `useLiveClobSocket` — subscribes to every outcome token of every market
 *      over the CLOB WebSocket. Writes straight into the per-market atoms.
 *   2. `useLivePricePolling` — hits Gamma every ~5s as a fallback, but yields
 *      whenever the socket is in `ws` mode and recently active.
 *
 * The page itself stays a server component; this tiny island is the only
 * place that needs browser APIs. Renders nothing — all updates flow through
 * Jotai atoms consumed by the chart + accordion.
 */
export function LivePriceSubscriber({ event }: { event: GammaEvent }) {
  // Already-resolved events don't produce any more trades, so skip the
  // socket + polling entirely: we'd just be burning a WS connection to
  // receive nothing. The chart still renders fine from the SSR snapshot.
  const isClosed =
    event.closed === true ||
    (event.markets !== undefined &&
      event.markets.length > 0 &&
      event.markets.every((m) => m.closed));

  const subscriptions = useMemo(
    () => (isClosed ? [] : buildSubscriptions(event)),
    [event, isClosed]
  );

  useLiveClobSocket(subscriptions);
  useLivePricePolling(isClosed ? "" : event.slug);

  return null;
}

/**
 * Walk every market in the event and emit one subscription per outcome
 * whose CLOB token id we actually know. The `outcomeCount` helps the WS
 * hook preserve complementary prices when only one side of a binary pair
 * trades.
 */
function buildSubscriptions(event: GammaEvent): ClobSubscription[] {
  const subs: ClobSubscription[] = [];
  for (const market of event.markets ?? []) {
    if (!market.clobTokenIds) continue;

    const tokenIds = parseJsonArrayString(market.clobTokenIds).map(String);
    // Count comes from `outcomes` because `clobTokenIds` is always parallel
    // to it; tokens without a matching outcome slot are ignored.
    const outcomes = parseJsonArrayString(market.outcomes).map(String);
    const outcomeCount = outcomes.length;

    tokenIds.forEach((assetId, outcomeIndex) => {
      if (!assetId || outcomeIndex >= outcomeCount) return;
      subs.push({
        assetId,
        marketId: market.id,
        outcomeIndex,
        outcomeCount,
      });
    });
  }
  return subs;
}
