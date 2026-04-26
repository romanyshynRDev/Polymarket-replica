"use client";

import { useAtomValue } from "jotai";
import { memo, useEffect, useRef, useState } from "react";

import { recentTradesByMarketIdAtom } from "@/state/atoms/live-trades";
import type { LiveTrade } from "@/state/atoms/live-trades";

/** How long each bubble stays on screen before we stop rendering it.
 *  Must cover CSS animation duration (~2.5s) + max `animationDelay` below. */
const BUBBLE_LIFETIME_MS = 3400;

/** Per card: show 3–5 bubbles at once (hash of `marketId` so grids feel varied). */
const MIN_BUBBLES = 3;
const MAX_BUBBLES = 5;

/** After a wave of at least this many bubbles has cleared, pause before the next wave. */
const MIN_WAVE_FOR_GAP = 3;
/** Quiet gap (ms) so the next +$ / −$ series feels deliberate, not a wall of numbers. */
const SERIES_GAP_MS = 1600;

function maxBubblesForMarket(marketId: string): number {
  let h = 2166136261;
  for (let i = 0; i < marketId.length; i++) {
    h ^= marketId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return MIN_BUBBLES + ((h >>> 0) % (MAX_BUBBLES - MIN_BUBBLES + 1));
}

type Props = {
  /** Market id whose trades feed this overlay. */
  marketId: string;
  /**
   * How to color bubbles.
   *   - `"binary"` (default): outcome 0 → green `+$`, outcome 1 → red `-$`.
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
  const visible = useVisibleBubbles(trades, tone, marketId);

  if (visible.length === 0) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {visible.map((trade, stackIndex) => (
        <Bubble
          key={trade.id}
          trade={trade}
          tone={tone}
          stackIndex={stackIndex}
          stackSize={visible.length}
        />
      ))}
    </div>
  );
}

function normOutcomeIndex(t: LiveTrade): number {
  const raw = t.outcomeIndex;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const n = Number(raw);
  return Number.isFinite(n) ? n : -1;
}

/**
 * For binary cards, never let one outcome crowd out the other: we always
 * reserve the newest in-window trade per side, then fill remaining slots
 * from the global tail (capped at `maxConcurrent`, typically 3–5).
 */
function pickVisibleTrades(fresh: LiveTrade[], tone: "binary" | "neutral", maxConcurrent: number): LiveTrade[] {
  if (fresh.length === 0) return [];
  if (tone !== "binary") return fresh.slice(-maxConcurrent);

  let newest0: LiveTrade | null = null;
  let newest1: LiveTrade | null = null;
  for (const t of fresh) {
    const oi = normOutcomeIndex(t);
    if (oi === 0 && (!newest0 || t.t > newest0.t)) newest0 = t;
    if (oi === 1 && (!newest1 || t.t > newest1.t)) newest1 = t;
  }

  const seen = new Set<string>();
  const out: LiveTrade[] = [];
  const push = (t: LiveTrade | null) => {
    if (!t || seen.has(t.id)) return;
    seen.add(t.id);
    out.push(t);
  };

  if (newest0) push(newest0);
  if (newest1) push(newest1);

  for (let i = fresh.length - 1; i >= 0 && out.length < maxConcurrent; i--) {
    push(fresh[i]);
  }

  out.sort((a, b) => a.t - b.t);
  return out.length > maxConcurrent ? out.slice(-maxConcurrent) : out;
}

/**
 * Keep only bubbles that are "young" (last `BUBBLE_LIFETIME_MS`) and cap
 * count. Chained timeouts (no fast interval) re-check the clock without
 * re-rendering every frame — avoids jank that makes the CSS motion look like
 * it “sticks” mid-flight.
 */
function useVisibleBubbles(trades: LiveTrade[], tone: "binary" | "neutral", marketId: string): LiveTrade[] {
  const [, force] = useState(0);
  const tradesRef = useRef(trades);
  tradesRef.current = trades;
  const maxConcurrent = maxBubblesForMarket(marketId);

  const seriesCooldownUntilRef = useRef(0);
  const peakInWaveRef = useRef(0);
  const waveGapArmedRef = useRef(true);
  const seriesGapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cutoff = Date.now() - BUBBLE_LIFETIME_MS;
  const freshBase = trades.filter((t) => t.t >= cutoff);
  const now = Date.now();
  const inSeriesGap = seriesCooldownUntilRef.current > 0 && now < seriesCooldownUntilRef.current;
  const fresh = inSeriesGap ? [] : freshBase;
  const visible = pickVisibleTrades(fresh, tone, maxConcurrent);

  if (visible.length > 0) {
    peakInWaveRef.current = Math.max(peakInWaveRef.current, visible.length);
    waveGapArmedRef.current = true;
  } else if (waveGapArmedRef.current && peakInWaveRef.current >= MIN_WAVE_FOR_GAP) {
    waveGapArmedRef.current = false;
    seriesCooldownUntilRef.current = now + SERIES_GAP_MS;
    if (seriesGapTimerRef.current) clearTimeout(seriesGapTimerRef.current);
    seriesGapTimerRef.current = setTimeout(() => {
      seriesGapTimerRef.current = null;
      seriesCooldownUntilRef.current = 0;
      peakInWaveRef.current = 0;
      waveGapArmedRef.current = true;
      force((n) => n + 1);
    }, SERIES_GAP_MS);
  } else if (now >= seriesCooldownUntilRef.current) {
    peakInWaveRef.current = 0;
    waveGapArmedRef.current = true;
  }

  useEffect(() => {
    let cancelled = false;
    const timeoutRef: { id: ReturnType<typeof setTimeout> | null } = { id: null };

    const clear = () => {
      if (timeoutRef.id !== null) {
        clearTimeout(timeoutRef.id);
        timeoutRef.id = null;
      }
    };

    const scheduleNext = () => {
      if (cancelled) return;
      clear();
      const t = tradesRef.current;
      if (t.length === 0) return;

      const innerCutoff = Date.now() - BUBBLE_LIFETIME_MS;
      const freshInner = t.filter((x) => x.t >= innerCutoff);
      if (freshInner.length === 0) {
        timeoutRef.id = setTimeout(() => {
          timeoutRef.id = null;
          if (!cancelled) {
            force((n) => n + 1);
            scheduleNext();
          }
        }, 2500);
        return;
      }

      const oldest = freshInner[0];
      const remaining = BUBBLE_LIFETIME_MS - (Date.now() - oldest.t);
      const delay = Math.min(Math.max(remaining + 50, 120), 1800);

      timeoutRef.id = setTimeout(() => {
        timeoutRef.id = null;
        if (!cancelled) {
          force((n) => n + 1);
          scheduleNext();
        }
      }, delay);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      clear();
    };
  }, [trades]);

  useEffect(
    () => () => {
      if (seriesGapTimerRef.current) {
        clearTimeout(seriesGapTimerRef.current);
        seriesGapTimerRef.current = null;
      }
    },
    []
  );

  return visible;
}

const Bubble = memo(function Bubble({
  trade,
  tone,
  stackIndex,
  stackSize,
}: {
  trade: LiveTrade;
  tone: "binary" | "neutral";
  stackIndex: number;
  stackSize: number;
}) {
  const seed = hashSeed(trade.id);

  const oi = normOutcomeIndex(trade);
  const isUp = oi === 0;
  const isDown = oi === 1;

  /**
   * Binary Up/Down: bubbles sit **before** the “Up” label (left side of left button)
   * and **after** the “Down” label (right side of right button), like Polymarket.
   */
  const pos =
    tone === "binary" && oi === 0
      ? { leftPct: 10 + (seed % 14), xform: "translateX(0)", justify: "justify-start" as const }
      : tone === "binary" && oi === 1
        ? { leftPct: 84 + (seed % 10), xform: "translateX(-100%)", justify: "justify-end" as const }
        : { leftPct: 8 + (seed % 72), xform: "translateX(-50%)", justify: "justify-center" as const };

  const color =
    tone === "neutral"
      ? "text-text-primary"
      : isUp
        ? "text-green-600"
        : isDown
          ? "text-red-500"
          : "text-text-primary";

  const signed =
    tone === "binary"
      ? isUp
        ? `+$${trade.usd}`
        : isDown
          ? `-$${trade.usd}`
          : `+$${trade.usd}`
      : `+$${trade.usd}`;

  /** Short stagger only — long delays made the bubble look frozen before motion. */
  const delayMs = (seed % 5) * 35;

  /** Tighter vertical step when 4–5 bubbles so they stay inside the button row. */
  const stackGapPx = stackSize >= 5 ? 7 : stackSize >= 4 ? 9 : 13;
  const bottomPx = 8 + (stackSize - 1 - stackIndex) * stackGapPx;

  return (
    <div
      className={`pointer-events-none absolute flex ${pos.justify}`}
      style={{
        left: `${pos.leftPct}%`,
        bottom: bottomPx,
        transform: pos.xform,
      }}
    >
      <span
        className={`trade-bubble relative text-[12px] font-semibold tabular-nums ${color}`}
        style={{ animationDelay: `${delayMs}ms` }}
      >
        {signed}
      </span>
    </div>
  );
});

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
