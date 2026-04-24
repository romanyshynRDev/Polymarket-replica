"use client";

import { useEffect } from "react";
import { useStore } from "jotai";

import { getEventBySlug } from "@/lib/api/polymarket";
import { parseJsonArrayString } from "@/lib/utils/format";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";

const DEFAULT_INTERVAL_MS = 5_000;

/**
 * Polls Gamma for fresh outcome prices and broadcasts them to
 * `livePriceByMarketIdAtom(marketId)` so the chart + accordion re-render.
 *
 * Design notes:
 * - We poll `/events?slug=...` (one request) rather than N CLOB token
 *   endpoints, so cost stays constant regardless of outcome count.
 * - `cache: "no-store"` forces a fresh body each tick; Gamma itself keeps
 *   recent prices behind a short edge cache, so we may still see stale
 *   values but they update within seconds.
 * - The loop pauses when the tab is hidden (saves requests) and resumes
 *   immediately on visibility change.
 * - We don't render anything — callers should mount this through a tiny
 *   `<LivePriceSubscriber />` component so the host page stays a server
 *   component.
 */
export function useLivePricePolling(slug: string, intervalMs: number = DEFAULT_INTERVAL_MS) {
  const store = useStore();

  useEffect(() => {
    if (!slug) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | null = null;
    let cancelled = false;

    const tick = async () => {
      if (cancelled) return;
      controller = new AbortController();

      try {
        const fresh = await getEventBySlug(slug, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (cancelled || !fresh?.markets) return;

        const now = Math.floor(Date.now() / 1000);
        for (const market of fresh.markets) {
          const outcomePrices = parseJsonArrayString(market.outcomePrices).map((p) =>
            Number(p)
          );
          // Ignore malformed responses (Gamma occasionally returns empty
          // strings while a market is being re-ranked).
          if (!outcomePrices.every((n) => Number.isFinite(n))) continue;

          store.set(livePriceByMarketIdAtom(market.id), {
            outcomePrices,
            updatedAt: now,
          });
        }
      } catch {
        // Silent: transient errors are expected (aborts, brief 5xx). The
        // next tick will recover. We deliberately don't surface this to the
        // UI because stale-but-visible prices are better than an error state.
      } finally {
        if (!cancelled && !document.hidden) {
          timer = setTimeout(tick, intervalMs);
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (timer) clearTimeout(timer);
        controller?.abort();
      } else if (!cancelled) {
        // Re-enter the loop on tab focus. We don't wait a full interval
        // because the user likely just returned and wants fresh data now.
        tick();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    tick();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [slug, intervalMs, store]);
}
