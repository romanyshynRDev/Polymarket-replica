import { atom, type PrimitiveAtom } from "jotai";

/**
 * A single CLOB trade observed through the live market channel.
 *
 * We keep only what the UI actually renders — a small USD amount, which
 * side of the market it landed on, and a unique `id` used for React keys
 * and to drive animation lifecycles.
 */
export type LiveTrade = {
  /** `${timestampMs}-${randomSuffix}` — unique even on rapid-fire trades. */
  id: string;
  /** Rounded USD size of the trade (e.g. `10` rendered as `"+$10"`). */
  usd: number;
  /**
   * Which outcome was traded, in the market's `outcomes` array ordering.
   * For a binary Yes/No market 0 = Yes, 1 = No; for Up/Down it's 0 = Up.
   */
  outcomeIndex: number;
  /** "BUY" or "SELL" of `outcomeIndex`. "BUY" = bullish on that outcome. */
  side: "BUY" | "SELL";
  /** Wall-clock time (ms) — lets consumers expire stale trades. */
  t: number;
};

/** How many trades we keep per market. Enough to feed the rise-and-fade
 *  animation without letting the buffer grow unbounded on busy markets. */
const MAX_TRADES_PER_MARKET = 12;

/**
 * Per-market ring buffer of the most recent live trades.
 *
 * - Newest entries are appended at the end (readers animate them upward).
 * - Writers must trim to `MAX_TRADES_PER_MARKET` to keep rendering cheap.
 * - Consumers that only care about the latest N can read `buffer.slice(-N)`.
 *
 * We roll our own factory (instead of `atomFamily`) for the same reason as
 * `livePriceByMarketIdAtom`: jotai/utils' family is deprecated in v3 and
 * warns in dev on v2, and the semantics we want here are trivial.
 */
const _tradeAtoms = new Map<string, PrimitiveAtom<LiveTrade[]>>();

export function recentTradesByMarketIdAtom(
  marketId: string
): PrimitiveAtom<LiveTrade[]> {
  let existing = _tradeAtoms.get(marketId);
  if (!existing) {
    existing = atom<LiveTrade[]>([]);
    _tradeAtoms.set(marketId, existing);
  }
  return existing;
}

/**
 * Minimal slice of the Jotai store interface we need to append a trade.
 * Narrower than `useStore`'s return type so callers from WS code don't
 * have to expose the full store and TS stays happy with primitive-atom
 * updater overloads.
 */
export type TradesStore = {
  get: <T>(atom: PrimitiveAtom<T>) => T;
  set: <T>(atom: PrimitiveAtom<T>, value: T) => void;
};

/**
 * Append a single trade to the ring buffer for `marketId`.
 *
 * Exported as a plain helper (rather than a writable atom) so the WS hook
 * can push without needing to know anything about the atom internals —
 * just pass the Jotai store + marketId.
 */
export function pushLiveTrade(
  store: TradesStore,
  marketId: string,
  trade: LiveTrade
) {
  const a = recentTradesByMarketIdAtom(marketId);
  const prev = store.get(a);
  const next =
    prev.length >= MAX_TRADES_PER_MARKET
      ? [...prev.slice(prev.length - MAX_TRADES_PER_MARKET + 1), trade]
      : [...prev, trade];
  store.set(a, next);
}
