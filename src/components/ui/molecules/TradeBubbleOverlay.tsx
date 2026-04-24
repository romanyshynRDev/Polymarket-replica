"use client";

import { useAtomValue } from "jotai";
import { useEffect, useState } from "react";

import { recentTradesByMarketIdAtom } from "@/state/atoms/live-trades";
import type { LiveTrade } from "@/state/atoms/live-trades";

/** How long each bubble stays on screen before we stop rendering it. */
const BUBBLE_LIFETIME_MS = 1800;

/** Max bubbles that may fly at once. Rapid-fire trades get coalesced into
 *  this many simultaneous animations so the card never looks crowded. */
const MAX_CONCURRENT = 3;

type Props = {
  /** Market id whose trades feed this overlay. */
  marketId: string;
  /**
   * How to color bubbles.
   *   - `"binary"` (default): outcomeIndex 0 (Yes/Up) is green, 1 is red.
   *   - `"neutral"`: a single accent color regardless of side.
   */
  tone?: "binary" | "neutral";
  /**
   * Extra class on the positioning wrapper. Consumers typically already
   * `position: relative` the card, so this sits absolute inside it.
   */
  className?: string;
};

/**
 * Small overlay that renders recent live trades as "+$X" bubbles that rise
 * and fade out over the host element. Purely decorative — pointer events
 * are disabled so it never intercepts clicks on the underlying card.
 *
 * Reads from `recentTradesByMarketIdAtom(marketId)` which is fed by the
 * CLOB websocket via `useLiveClobSocket`. Markets without a live
 * subscriber simply render nothing.
 */
export function TradeBubbleOverlay({
  marketId,
  tone = "binary",
  className = "",
}: Props) {
  const trades = useAtomValue(recentTradesByMarketIdAtom(marketId));
  const visible = useVisibleBubbles(trades);

  if (visible.length === 0) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {visible.map((trade) => (
        <Bubble key={trade.id} trade={trade} tone={tone} />
      ))}
    </div>
  );
}

/**
 * Keep only bubbles that are "young" (last `BUBBLE_LIFETIME_MS`) and the
 * newest `MAX_CONCURRENT` at that. A short polling tick drops expired
 * bubbles without needing per-bubble timers.
 */
function useVisibleBubbles(trades: LiveTrade[]): LiveTrade[] {
  const [, force] = useState(0);

  // Expire old bubbles as wall-clock time passes — even if no new trade
  // arrives, stale ones need to drop out of the list once their animation
  // has finished.
  useEffect(() => {
    if (trades.length === 0) return;
    const oldest = trades[0];
    const remaining = BUBBLE_LIFETIME_MS - (Date.now() - oldest.t);
    if (remaining <= 0) {
      force((n) => n + 1);
      return;
    }
    const id = setTimeout(() => force((n) => n + 1), remaining + 50);
    return () => clearTimeout(id);
  }, [trades]);

  const cutoff = Date.now() - BUBBLE_LIFETIME_MS;
  const fresh = trades.filter((t) => t.t >= cutoff);
  return fresh.slice(-MAX_CONCURRENT);
}

function Bubble({ trade, tone }: { trade: LiveTrade; tone: "binary" | "neutral" }) {
  // Horizontal jitter so rapid-fire bubbles don't stack on the exact same
  // x — derive deterministically from the id so SSR and hydration agree.
  const seed = hashSeed(trade.id);
  const leftPct = 8 + (seed % 72); // 8% .. 80%

  const color =
    tone === "neutral"
      ? "text-text-primary"
      : trade.side === "BUY"
      ? "text-green-600"
      : "text-red-500";

  return (
    <span
      className={`trade-bubble absolute bottom-2 text-[12px] font-semibold tabular-nums ${color}`}
      style={{
        left: `${leftPct}%`,
        // Tiny per-bubble delay so same-frame bursts look like a stream
        // instead of one chorus. Capped so nothing feels sluggish.
        animationDelay: `${(seed % 7) * 40}ms`,
      }}
    >
      +${trade.usd}
    </span>
  );
}

/**
 * Cheap deterministic hash of a string -> small unsigned integer. Used
 * for the visual jitter so the same `trade.id` always produces the same
 * position during SSR and client render (no hydration mismatch).
 */
function hashSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 10_000;
}
