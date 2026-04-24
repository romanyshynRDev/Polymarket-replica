import { atom } from "jotai";
import { atomFamily } from "jotai/utils";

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
 * Per-market atom holding the most recent live sample.
 *
 * Using `atomFamily` means each row in the outcomes accordion subscribes
 * only to its own market — updating one market's price does not trigger a
 * re-render of unrelated rows. Consumers should default to the server-
 * rendered `outcomePrices` when the atom is still `null` (no poll yet).
 */
export const livePriceByMarketIdAtom = atomFamily((_marketId: string) =>
  atom<MarketLivePrice | null>(null)
);
