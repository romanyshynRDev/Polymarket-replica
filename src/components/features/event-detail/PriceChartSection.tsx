"use client";

import { atom, useAtom, useAtomValue } from "jotai";
import { useEffect, useMemo, useState } from "react";

import { getPricesHistory } from "@/lib/api/polymarket";
import type { PricePoint } from "@/lib/api/polymarket";
import type { GammaEvent, GammaMarket, Outcome } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { chartIntervalAtom } from "@/state/atoms/event-detail";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";
import type { MarketLivePrice } from "@/state/atoms/live-prices";
import { liveConnectionAtom } from "@/state/atoms/live-connection";
import { parseJsonArrayString, formatPercent } from "@/lib/utils/format";
import { LineChart } from "@/components/ui/molecules/LineChart";
import type { LineSeries } from "@/components/ui/molecules/LineChart";
import { TimeIntervalSelector } from "@/components/ui/molecules/TimeIntervalSelector";
import { LiveStatusChip } from "@/components/ui/molecules/LiveStatusChip";
import { useThrottledValue } from "@/hooks/useThrottledValue";

/**
 * Feature-level chart section.
 *
 * Responsibilities:
 *   - pick which outcomes to plot (top-N by current price)
 *   - fetch CLOB `/prices-history` for each in parallel on interval change
 *   - render the chart (via the pure `LineChart` atom) and a legend
 *   - for binary markets fall back to the single-line / area view so the
 *     chart still looks "full" on a Yes/No event
 *
 * The chart itself is purely presentational — data shaping happens here.
 */

/** How many non-binary outcomes to chart simultaneously. */
const MAX_SERIES = 4;

/**
 * Palette borrowed from Polymarket's own chart. Ordering matters — the
 * highest-probability outcome gets the first (most prominent) color.
 */
const PALETTE = [
  "#2D9CDB", // blue
  "#EB5757", // red
  "#9B51E0", // purple
  "#F2994A", // orange
  "#27AE60", // green
  "#56CCF2", // cyan
];

type Track = {
  outcome: Outcome;
  /** CLOB token id — used as the series key and for historical fetches. */
  tokenId: string;
  /** Market id that owns this token — used to read live-price atoms. */
  marketId: string;
  /** Position of this outcome inside its market's `outcomePrices` array. */
  outcomeIndex: number;
  color: string;
};

export function PriceChartSection({ event }: { event: GammaEvent }) {
  const firstMarket: GammaMarket | undefined = event.markets?.[0];

  // Decide up front which outcomes we'll chart and memoize by event id so we
  // don't re-shuffle tracks on unrelated renders.
  const { tracks, isBinary } = useMemo(
    () => pickTracks(event.markets ?? []),
    [event.markets]
  );

  const [chartInterval, setChartInterval] = useAtom(chartIntervalAtom);
  const [seriesData, setSeriesData] = useState<Record<string, PricePoint[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Combine all per-market live atoms into a single derived atom so we get
  // one subscription per render of this section, regardless of outcome
  // count. The array order matches `tracks` so we can zip them together.
  const liveByTrackAtom = useMemo(
    () =>
      atom((get) =>
        tracks.map((t) => get(livePriceByMarketIdAtom(t.marketId)))
      ),
    [tracks]
  );
  const liveByTrack = useAtomValue(liveByTrackAtom);
  const connection = useAtomValue(liveConnectionAtom);

  // Fetch all tracked token histories in parallel; cancel on unmount/interval
  // change via the `cancelled` flag (React guarantees cleanup runs first).
  // All state mutations happen inside the async IIFE so React doesn't see
  // a synchronous cascading render from inside the effect body.
  useEffect(() => {
    if (!tracks.length) return;
    let cancelled = false;

    (async () => {
      setError(null);
      setIsLoading(true);

      try {
        const entries = await Promise.all(
          tracks.map(async (t) => {
            try {
              const history = await getPricesHistory(t.tokenId, chartInterval);
              return [t.tokenId, history] as const;
            } catch {
              return [t.tokenId, [] as PricePoint[]] as const;
            }
          })
        );
        if (cancelled) return;
        setSeriesData(Object.fromEntries(entries));
      } catch (e: unknown) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load chart");
        setSeriesData({});
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tracks, chartInterval]);

  const series: LineSeries[] = useMemo(
    () =>
      tracks
        .map((t, i) => {
          const historical = seriesData[t.tokenId] ?? [];
          const live = liveByTrack[i];
          return {
            id: t.tokenId,
            label: t.outcome.name,
            color: t.color,
            points: appendLivePoint(historical, live, t.outcomeIndex),
          };
        })
        // Keep only series that actually have data — prevents empty 0% flatlines
        // that show up while individual fetches fail/timeout.
        .filter((s) => s.points.length > 0),
    [tracks, seriesData, liveByTrack]
  );

  // For the big headline figure we use the primary track (first one) and
  // prefer the live price whenever it's available so the % doesn't lag.
  const primary = tracks[0];
  const primarySeries = primary ? series.find((s) => s.id === primary.tokenId)?.points ?? [] : [];
  const currentP = primarySeries.at(-1)?.p ?? null;
  const startP = primarySeries[0]?.p ?? null;

  // Every numeric readout in the header (big %, change-%, pulse pill)
  // reads off `displayP`, which lags `currentP` by up to ~1s. The chart
  // itself keeps using the raw `series`, so the line + pulse marker stay
  // snappy while the human-readable digits no longer flicker on every
  // 0.2¢ bid/ask wiggle.
  const displayP = useThrottledValue(currentP, 1000);
  const changePct =
    displayP !== null && startP !== null && startP !== 0
      ? ((displayP - startP) / startP) * 100
      : null;
  const changeIsPositive = (changePct ?? 0) >= 0;

  const headline = isBinary
    ? firstMarket?.question ?? event.title
    : primary?.outcome.name ?? event.title;

  // An event is "closed" in Gamma-speak either when the wrapper event is
  // marked closed or when every underlying market has been resolved. For
  // UX purposes they're indistinguishable — no further trades will happen,
  // so the status chip should say so instead of misleading the user with
  // a yellow "Delayed".
  const isClosed =
    event.closed === true ||
    (event.markets !== undefined &&
      event.markets.length > 0 &&
      event.markets.every((m) => m.closed));

  // Pulse only while the WS is actively feeding us updates. When the socket
  // closes, `liveConnectionAtom.mode` flips to "polling" and the pulse
  // disappears — extra animation is distracting when data is only trickling
  // in every few seconds via HTTP.
  const pulseSeriesId =
    primary && connection.mode === "ws" ? primary.tokenId : null;
  // Floating pill next to the pulse marker. Mirrors the big headline % so the
  // number stays visible even if the user scrolls the chart into view.
  // Uses the same throttled `displayP` for visual consistency with the
  // headline — otherwise the pill would tick at WS cadence while the
  // headline updates every second, which looks weirdly out of sync.
  const pulseLabel =
    pulseSeriesId !== null && displayP !== null ? formatPercent(displayP) : null;

  return (
    <section
      id="group-chart-container"
      aria-label="Price history"
      className="mt-6 rounded-lg bg-neutral-0 p-4 shadow-sm shadow-black/4 dark:bg-neutral-50"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="truncate text-[13px] text-text-tertiary" title={headline}>
              {headline}
            </div>
            <LiveStatusChip isClosed={isClosed} />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className="text-[28px] font-semibold tabular-nums text-text-primary"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {displayP !== null ? formatPercent(displayP) : "—"}
            </span>
            {changePct !== null ? (
              <span
                className={`text-[13px] font-medium tabular-nums ${
                  changeIsPositive ? "text-green-600" : "text-red-500"
                }`}
              >
                {changeIsPositive ? "▲" : "▼"} {Math.abs(changePct).toFixed(1)}%
              </span>
            ) : null}
            {isLoading ? (
              <span className="text-[12px] text-text-tertiary">Loading…</span>
            ) : null}
          </div>
        </div>

        <TimeIntervalSelector value={chartInterval} onChange={setChartInterval} />
      </div>

      <div
        className="mt-3"
        style={{ height: 280 }}
        aria-busy={isLoading}
        aria-live="polite"
      >
        {error ? (
          <div className="flex h-full items-center justify-center text-[13px] text-text-tertiary">
            {error}
          </div>
        ) : (
          <LineChart
            series={series}
            height={280}
            className="h-full w-full"
            showArea={isBinary}
            pulseSeriesId={pulseSeriesId}
            pulseLabel={pulseLabel}
          />
        )}
      </div>

      {!isBinary && tracks.length > 1 ? <Legend series={series} tracks={tracks} /> : null}
    </section>
  );
}

function Legend({ series, tracks }: { series: LineSeries[]; tracks: Track[] }) {
  const byId = new Map(series.map((s) => [s.id, s]));
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-label="Chart legend">
      {tracks.map((t) => {
        const s = byId.get(t.tokenId);
        const current = s?.points.at(-1)?.p ?? null;
        return (
          <li key={t.tokenId} className="flex items-center gap-2 text-[13px]">
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: t.color }}
            />
            <span className="text-text-primary" style={{ fontWeight: 540 }}>
              {t.outcome.name}
            </span>
            {current !== null ? (
              <span className="tabular-nums text-text-tertiary">{formatPercent(current)}</span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Minimum gap between two points on the live tail, in seconds.
 *  Anything arriving sooner just updates the trailing point in place, which
 *  keeps the line visibly following the current price without exploding the
 *  series into thousands of near-identical samples. */
const LIVE_TAIL_GAP_SEC = 3;

/**
 * Merge a historical series with the latest live sample for that outcome.
 *
 * Semantics:
 *   - No live sample → return history unchanged.
 *   - No history yet → seed the series with a single `{ t, p }` point.
 *   - Live sample older/equal to the tail → no-op (out-of-order drop).
 *   - Live sample within `LIVE_TAIL_GAP_SEC` of the tail → **replace** the
 *     tail so the chart's rightmost point always reflects the current
 *     price (the line smoothly tracks live moves).
 *   - Otherwise → **append** a new point so the series visibly "grows" over
 *     time, matching Polymarket's live-update feel.
 *
 * Returning a new array when the shape changes keeps React/Jotai memoization
 * checks honest (same reference when nothing changed, fresh array otherwise).
 */
function appendLivePoint(
  historical: PricePoint[],
  live: MarketLivePrice | null,
  outcomeIndex: number
): PricePoint[] {
  if (!live) return historical;
  const livePrice = live.outcomePrices[outcomeIndex];
  if (!Number.isFinite(livePrice)) return historical;

  const last = historical[historical.length - 1];
  if (!last) return [{ t: live.updatedAt, p: livePrice }];

  const dt = live.updatedAt - last.t;
  if (dt <= 0) return historical;

  const nextPoint = { t: live.updatedAt, p: livePrice };

  if (dt < LIVE_TAIL_GAP_SEC) {
    // Replace the tail so the last point mirrors the live price.
    const copy = historical.slice(0, -1);
    copy.push(nextPoint);
    return copy;
  }

  return [...historical, nextPoint];
}

/* ------------------------------------------------------------------
 * Track selection
 * ------------------------------------------------------------------ */

/**
 * Decide which outcome tokens to chart.
 *
 * Polymarket events come in two flavors that we both need to support:
 *
 *   1. Binary event — one market with outcomes ["Yes", "No"]. We chart the
 *      "Yes" token and show an area fill, so the chart is never empty.
 *
 *   2. Multi-outcome event — either:
 *        a) a single market with N outcomes (rare today), or
 *        b) N sibling markets, each binary, where each market represents one
 *           outcome bucket (e.g. "180-199 bps"). This is how PM models Fed
 *           rate decisions today, so it's by far the common case.
 *
 *   For multi-outcome events we pick the top `MAX_SERIES` outcomes by current
 *   price, since plotting every single bucket creates a noisy chart.
 */
function pickTracks(markets: GammaMarket[]): { tracks: Track[]; isBinary: boolean } {
  if (markets.length === 0) return { tracks: [], isBinary: false };

  const firstMarket = markets[0];
  const firstOutcomes = parseOutcomes(firstMarket);
  const firstIsYesNo =
    firstOutcomes.length === 2 &&
    firstOutcomes.some((o) => o.name === "Yes") &&
    firstOutcomes.some((o) => o.name === "No");

  // Case 1: a single binary market — classic "Yes/No" event.
  if (markets.length === 1 && firstIsYesNo) {
    const yes = firstOutcomes.find((o) => o.name === "Yes")!;
    const outcomeIndex = firstOutcomes.indexOf(yes);
    const tokenId = extractTokenIdAt(firstMarket, outcomeIndex);
    if (!tokenId) return { tracks: [], isBinary: true };

    return {
      tracks: [
        {
          outcome: yes,
          tokenId,
          marketId: firstMarket.id,
          outcomeIndex,
          color: PALETTE[0],
        },
      ],
      isBinary: true,
    };
  }

  type Candidate = Omit<Track, "color">;

  // Case 2a: one market with N outcomes — rare but supported.
  if (markets.length === 1 && !firstIsYesNo) {
    const candidates: Candidate[] = firstOutcomes
      .map((o, idx) => {
        const tokenId = extractTokenIdAt(firstMarket, idx);
        return tokenId
          ? {
              outcome: o,
              tokenId,
              marketId: firstMarket.id,
              outcomeIndex: idx,
            }
          : null;
      })
      .filter((x): x is Candidate => x !== null);

    const top = [...candidates]
      .sort((a, b) => b.outcome.price - a.outcome.price)
      .slice(0, MAX_SERIES);

    return {
      tracks: top.map((c, i) => ({ ...c, color: PALETTE[i % PALETTE.length] })),
      isBinary: false,
    };
  }

  // Case 2b: many sibling binary markets, each representing one bucket.
  const candidates: Candidate[] = markets
    .map((m) => {
      const outcomes = parseOutcomes(m);
      // "Yes" side is the probability of this bucket being hit.
      const yesIdx = outcomes.findIndex((o) => o.name === "Yes");
      if (yesIdx === -1) return null;
      const tokenId = extractTokenIdAt(m, yesIdx);
      if (!tokenId) return null;
      return {
        outcome: {
          // Label by the market's question (PM uses this as the bucket name).
          name: cleanBucketLabel(m.question),
          price: outcomes[yesIdx].price,
        } satisfies Outcome,
        tokenId,
        marketId: m.id,
        outcomeIndex: yesIdx,
      } satisfies Candidate;
    })
    .filter((x): x is Candidate => x !== null);

  const top = [...candidates]
    .sort((a, b) => b.outcome.price - a.outcome.price)
    .slice(0, MAX_SERIES);

  return {
    tracks: top.map((c, i) => ({ ...c, color: PALETTE[i % PALETTE.length] })),
    isBinary: false,
  };
}

/**
 * `clobTokenIds` is a JSON-encoded array; index N corresponds to `outcomes[N]`.
 */
function extractTokenIdAt(market: GammaMarket, index: number): string | null {
  if (!market.clobTokenIds) return null;
  const tokens = parseJsonArrayString(market.clobTokenIds).map(String);
  return tokens[index] ?? null;
}

/**
 * Strip the shared prefix Polymarket uses for bucket markets so the legend
 * stays short. e.g. "Fed decision in January? (180-199)" -> "180-199".
 */
function cleanBucketLabel(question: string): string {
  const trimmed = question.replace(/\?$/, "").trim();
  // Try to pull a parenthesized suffix first.
  const paren = trimmed.match(/\(([^)]+)\)\s*$/);
  if (paren) return paren[1].trim();
  // Otherwise use the text after the last colon/hyphen if present.
  const split = trimmed.split(/[:\-—]\s+/);
  return split[split.length - 1].trim();
}
