"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "jotai";

import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";
import { liveConnectionAtom } from "@/state/atoms/live-connection";
import { pushLiveTrade, type LiveTrade } from "@/state/atoms/live-trades";

const WS_URL = "wss://ws-subscriptions-clob.polymarket.com/ws/market";

/**
 * Heartbeat cadence required by the CLOB market channel.
 * Server drops the connection if we don't ping within ~10s.
 */
const HEARTBEAT_MS = 10_000;

const INITIAL_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

/** Drop rapid `last_trade_price` bubble emissions per (market, outcome); prices still update every message. */
const TRADE_BUBBLE_MIN_INTERVAL_MS = 800;

/**
 * Live-price smoothing (low-pass filter).
 *
 * The CLOB market channel pumps `best_bid_ask` updates several times per
 * second, and the resulting mid-price wobbles by ~0.1–0.5¢ even when there
 * is no real market movement. That wobble flips the displayed integer
 * percent back and forth (e.g. 48% → 49% → 48%) and makes the chart tail
 * twitch. A single-pole EMA over the stream damps the noise while still
 * converging quickly on real moves.
 *
 * `EMA_ALPHA` is the weight of each new sample — lower = smoother but
 * laggier. 0.25 is a good compromise: ~5 ticks to cover ~76% of a real
 * move, which feels instant to a human but kills the flicker.
 *
 * `SNAP_THRESHOLD` is the "this is not noise" escape hatch — whenever an
 * incoming price differs from the smoothed value by more than this (in
 * absolute probability), we bypass the filter and snap to the new value.
 * This keeps the UI responsive to genuine jumps (news, large trade fills).
 */
const EMA_ALPHA = 0.25;
const SNAP_THRESHOLD = 0.05;

/**
 * Subscription descriptor — tells the hook which asset (CLOB token) to
 * subscribe to, and how to map its updates back into our per-market atom.
 */
export type ClobSubscription = {
  /** CLOB token id — used as both the subscription key and server asset id. */
  assetId: string;
  /** Gamma market id that owns this asset. */
  marketId: string;
  /** Position of this outcome inside the market's `outcomePrices` array. */
  outcomeIndex: number;
  /** Length of the market's `outcomePrices` array — so we can preserve other sides. */
  outcomeCount: number;
};

/**
 * Open a CLOB market-channel websocket and broadcast its price updates to
 * `livePriceByMarketIdAtom`. Coexists with `useLivePricePolling`:
 * - On every message we bump `liveConnectionAtom.mode = "ws"` so polling yields.
 * - On close/error the mode is downgraded to `"polling"` and the polling
 *   loop takes over seamlessly.
 *
 * Reconnect uses exponential backoff capped at 30s. The tab's visibility is
 * not handled here — browsers already freeze the socket on hidden tabs, and
 * the polling hook pauses in sync via `document.hidden`.
 */
export function useLiveClobSocket(subscriptions: ClobSubscription[]) {
  const store = useStore();

  // Stable join so the effect only re-runs when the *set* of assets changes.
  // This avoids tearing the socket down whenever a parent re-renders with a
  // new-but-equivalent subscriptions array.
  const key = useMemo(
    () =>
      subscriptions
        .map((s) => `${s.marketId}:${s.outcomeIndex}:${s.assetId}`)
        .sort()
        .join("|"),
    [subscriptions]
  );

  useEffect(() => {
    if (!subscriptions.length) return;

    // Asset -> (market, index, count) lookup; walking the message path.
    const assetMap = new Map<string, ClobSubscription>();
    for (const s of subscriptions) assetMap.set(s.assetId, s);

    let ws: WebSocket | null = null;
    let cancelled = false;
    let backoffMs = INITIAL_BACKOFF_MS;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    // Under React Strict Mode (dev) every effect runs mount -> cleanup ->
    // mount synchronously. If we open the socket in the first mount the
    // cleanup kills it while it's still in CONNECTING state, producing the
    // noisy "WebSocket is closed before the connection is established"
    // browser warning. Deferring `connect()` by a tick lets the first
    // cleanup run before we ever touch the network.
    let openTimer: ReturnType<typeof setTimeout> | null = null;

    // Per-asset smoothed price. Seeded on the first update we see for each
    // asset, then EMA-updated on subsequent ticks. Local to the effect so
    // the buffer resets cleanly when we resubscribe to a different event.
    const smoothedByAsset = new Map<string, number>();
    const lastTradeBubblePushAt = new Map<string, number>();

    /**
     * Pull the next displayable price for `assetId`, applying EMA + snap
     * semantics described near `EMA_ALPHA` above. Returns the value we
     * should broadcast to the atom (never the raw incoming).
     */
    const smoothPrice = (assetId: string, incoming: number): number => {
      const prev = smoothedByAsset.get(assetId);
      // First sample we've ever seen for this asset — seed with the raw.
      if (prev === undefined) {
        smoothedByAsset.set(assetId, incoming);
        return incoming;
      }
      // Big moves are almost certainly real; don't make the user wait for
      // the filter to catch up.
      if (Math.abs(incoming - prev) >= SNAP_THRESHOLD) {
        smoothedByAsset.set(assetId, incoming);
        return incoming;
      }
      const next = prev + EMA_ALPHA * (incoming - prev);
      smoothedByAsset.set(assetId, next);
      return next;
    };

    const clearTimers = () => {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (openTimer) {
        clearTimeout(openTimer);
        openTimer = null;
      }
    };

    const applyPriceUpdate = (assetId: string, price: number) => {
      const entry = assetMap.get(assetId);
      if (!entry || !Number.isFinite(price)) return;

      // Smooth first — the atom is what drives every UI surface (chart tail,
      // headline %, accordion row) and we want all of them to share the same
      // damped value instead of re-applying the filter independently.
      const smoothed = smoothPrice(assetId, price);

      const now = Math.floor(Date.now() / 1000);
      const marketAtom = livePriceByMarketIdAtom(entry.marketId);
      const current = store.get(marketAtom);

      // Start from the previously known vector (if any) so we don't wipe
      // the other outcome's price. Pad to the expected length.
      const next: number[] = current
        ? current.outcomePrices.slice()
        : new Array(entry.outcomeCount).fill(NaN);
      while (next.length < entry.outcomeCount) next.push(NaN);
      next[entry.outcomeIndex] = smoothed;

      // For binary markets (exactly 2 sides) the complementary price is
      // (1 - price) by construction. Fill it in unless WS already set it,
      // so the accordion row stays consistent even if we only hear one side.
      if (entry.outcomeCount === 2) {
        const other = 1 - entry.outcomeIndex;
        if (!Number.isFinite(next[other])) next[other] = 1 - smoothed;
      }

      store.set(marketAtom, { outcomePrices: next, updatedAt: now });
      store.set(liveConnectionAtom, { mode: "ws", lastMessageAt: now });
    };

    const handleMessage = (msg: unknown): void => {
      if (Array.isArray(msg)) {
        for (const m of msg) handleMessage(m);
        return;
      }
      if (!msg || typeof msg !== "object") return;

      const data = msg as Record<string, unknown>;
      const eventType = typeof data.event_type === "string" ? data.event_type : "";

      switch (eventType) {
        case "last_trade_price": {
          const assetId = typeof data.asset_id === "string" ? data.asset_id : null;
          const price = Number(data.price);
          if (assetId && Number.isFinite(price)) applyPriceUpdate(assetId, price);

          // `last_trade_price` also tells us about the actual fill, not just
          // the new mid. Emit it to `recentTradesByMarketIdAtom` so surfaces
          // like the featured-card "bubbles" can animate real activity.
          //
          // Size on CLOB is denominated in shares; USD = size * price (each
          // share pays out $1 on resolution). We skip zero/invalid trades
          // and tiny sub-dollar noise (common on test-market probes).
          if (assetId) {
            const sub = assetMap.get(assetId);
            const size = Number(data.size);
            const rawSide = typeof data.side === "string" ? data.side.toUpperCase() : "";
            const side: "BUY" | "SELL" | null =
              rawSide === "BUY" || rawSide === "SELL" ? rawSide : null;
            if (
              sub &&
              side &&
              Number.isFinite(size) &&
              Number.isFinite(price) &&
              size > 0 &&
              price > 0
            ) {
              const usd = Math.round(size * price);
              if (usd >= 1) {
                const now = Date.now();
                const bubbleKey = `${sub.marketId}:${sub.outcomeIndex}`;
                const lastBubble = lastTradeBubblePushAt.get(bubbleKey) ?? 0;
                if (now - lastBubble >= TRADE_BUBBLE_MIN_INTERVAL_MS) {
                  lastTradeBubblePushAt.set(bubbleKey, now);
                  const trade: LiveTrade = {
                    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
                    usd,
                    outcomeIndex: sub.outcomeIndex,
                    side,
                    t: now,
                  };
                  pushLiveTrade(store, sub.marketId, trade);
                }
              }
            }
          }
          return;
        }

        case "best_bid_ask": {
          const assetId = typeof data.asset_id === "string" ? data.asset_id : null;
          const bid = Number(data.best_bid);
          const ask = Number(data.best_ask);
          if (assetId && Number.isFinite(bid) && Number.isFinite(ask) && bid > 0 && ask > 0) {
            applyPriceUpdate(assetId, (bid + ask) / 2);
          }
          return;
        }

        case "book": {
          // Initial snapshot when we first subscribe — compute a synthetic
          // mid-price so the UI has something to show before trades arrive.
          const assetId = typeof data.asset_id === "string" ? data.asset_id : null;
          const bids = Array.isArray(data.bids) ? data.bids : [];
          const asks = Array.isArray(data.asks) ? data.asks : [];
          if (!assetId || !bids.length || !asks.length) return;

          const bidPrices = bids
            .map((b) => (b as { price?: string }).price)
            .map(Number)
            .filter((n) => Number.isFinite(n) && n > 0);
          const askPrices = asks
            .map((a) => (a as { price?: string }).price)
            .map(Number)
            .filter((n) => Number.isFinite(n) && n > 0);

          if (bidPrices.length && askPrices.length) {
            const mid = (Math.max(...bidPrices) + Math.min(...askPrices)) / 2;
            applyPriceUpdate(assetId, mid);
          }
          return;
        }

        // Other types (`price_change`, `tick_size_change`, …) don't give us
        // a clean single-value price without re-deriving best bid/ask, so we
        // skip them and rely on `best_bid_ask` + `last_trade_price`.
        default:
          return;
      }
    };

    const markDisconnected = () => {
      store.set(liveConnectionAtom, (prev) =>
        prev.mode === "ws" ? { mode: "polling", lastMessageAt: prev.lastMessageAt } : prev
      );
    };

    const connect = () => {
      if (cancelled) return;

      try {
        ws = new WebSocket(WS_URL);
      } catch {
        // Constructor itself failed (bad URL, offline). Fall back to polling.
        markDisconnected();
        scheduleReconnect();
        return;
      }

      ws.addEventListener("open", () => {
        if (cancelled || !ws) return;
        try {
          ws.send(
            JSON.stringify({
              type: "market",
              assets_ids: Array.from(assetMap.keys()),
              custom_feature_enabled: true,
            })
          );
        } catch {
          // If we can't even send the subscribe frame, bail and let close
          // handler schedule a reconnect.
          ws.close();
          return;
        }

        backoffMs = INITIAL_BACKOFF_MS;

        heartbeatTimer = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            try {
              ws.send("PING");
            } catch {
              /* ignored */
            }
          }
        }, HEARTBEAT_MS);
      });

      ws.addEventListener("message", (evt) => {
        const data = evt.data;
        // Heartbeat response from server — nothing to do.
        if (typeof data === "string" && (data === "PONG" || data === "pong")) return;
        if (typeof data !== "string") return;

        try {
          const parsed = JSON.parse(data);
          handleMessage(parsed);
        } catch {
          // Malformed frame. Ignore.
        }
      });

      const onClose = () => {
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        markDisconnected();
        if (!cancelled) scheduleReconnect();
      };

      ws.addEventListener("close", onClose);
      ws.addEventListener("error", () => ws?.close());
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      reconnectTimer = setTimeout(() => {
        backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
        connect();
      }, backoffMs);
    };

    // Small delay so Strict Mode's mount/cleanup/mount dance doesn't
    // construct a socket that we immediately tear down.
    openTimer = setTimeout(() => {
      openTimer = null;
      connect();
    }, 50);

    return () => {
      cancelled = true;
      clearTimers();
      if (ws) {
        try {
          ws.close();
        } catch {
          /* ignored */
        }
        ws = null;
      }
    };
    // `subscriptions` deliberately omitted — it's captured via the stable
    // `key` dep, and re-running the effect tears down + rebuilds the socket.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, store]);
}
