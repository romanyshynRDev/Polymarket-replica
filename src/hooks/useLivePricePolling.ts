"use client";

import { useEffect } from "react";
import { useStore } from "jotai";

import { parseJsonArrayString } from "@/lib/utils/format";
import type { GammaEvent } from "@/state/types/polymarket";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";
import {
  liveConnectionAtom,
  WS_FRESHNESS_WINDOW_SEC,
} from "@/state/atoms/live-connection";

const DEFAULT_INTERVAL_MS = 5_000;

/**
 * Polls for fresh outcome prices and broadcasts them to
 * `livePriceByMarketIdAtom(marketId)` so the chart + accordion re-render.
 *
 * Design notes:
 * - Requests go through our own `/api/event/[slug]` route because Gamma
 *   itself doesn't send CORS headers, and we want one request per tick
 *   regardless of outcome count.
 * - `cache: "no-store"` on both the client fetch and the server route
 *   forces fresh values every tick; Gamma keeps recent prices behind a
 *   short edge cache, so we may still see small lags but they update
 *   within seconds.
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

      // Yield to the CLOB WebSocket when it's actively feeding updates — no
      // point spending a Gamma request on data we already have.
      const nowSec = Math.floor(Date.now() / 1000);
      const conn = store.get(liveConnectionAtom);
      if (conn.mode === "ws" && nowSec - conn.lastMessageAt < WS_FRESHNESS_WINDOW_SEC) {
        timer = setTimeout(tick, intervalMs);
        return;
      }

      controller = new AbortController();

      try {
        const res = await fetch(`/api/event/${encodeURIComponent(slug)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const fresh = (await res.json()) as GammaEvent | null;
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

        // Only take credit for the "polling" mode if the WS isn't currently
        // providing fresher data. This keeps UI indicators from flapping.
        store.set(liveConnectionAtom, (prev) =>
          prev.mode === "ws" && now - prev.lastMessageAt < WS_FRESHNESS_WINDOW_SEC
            ? prev
            : { mode: "polling", lastMessageAt: now }
        );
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
