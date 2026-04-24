import { atom, type PrimitiveAtom } from "jotai";

/**
 * A single live-price sample for one market, produced by the polling loop.
 *
 * - `outcomePrices` mirrors the order of `GammaMarket.outcomes` (same shape
 *   as `GammaMarket.outcomePrices`, but already parsed to numbers).
 * - `updatedAt` is a unix-seconds timestamp so we can plot it on the chart
 *   time axis without converting between ms and seconds elsewhere.
 */
export type MarketLivePrice = {
  outcomePrices: number[];
  updatedAt: number;
};

/**
 * Per-market atom cache keyed by Gamma market id.
 *
 * Giving each market its own atom means the outcomes accordion row and the
 * chart series for that market only re-render when *that* market's price
 * changes — an update to one market does not invalidate any other.
 *
 * We roll our own tiny factory here rather than `atomFamily` because
 * `jotai/utils`' family is deprecated in v3 (and logs a warning in dev on
 * v2). The semantics we need are trivial: a stable atom per string key,
 * pinned for the lifetime of the tab.
 */
const _livePriceAtoms = new Map<string, PrimitiveAtom<MarketLivePrice | null>>();

export function livePriceByMarketIdAtom(
  marketId: string
): PrimitiveAtom<MarketLivePrice | null> {
  let existing = _livePriceAtoms.get(marketId);
  if (!existing) {
    existing = atom<MarketLivePrice | null>(null);
    _livePriceAtoms.set(marketId, existing);
  }
  return existing;
}
