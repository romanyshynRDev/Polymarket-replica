import { fetchJson, type ApiFetchOptions } from "./http";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";

const GAMMA_BASE_URL = "https://gamma-api.polymarket.com";
const CLOB_BASE_URL = "https://clob.polymarket.com";

export type GetEventsParams = {
  closed?: boolean;
  limit?: number;
  offset?: number;
  order?: string;
  ascending?: boolean;
  active?: boolean;
  tag_slug?: string;
};

export async function getEvents(params: GetEventsParams = {}) {
  const url = new URL(`${GAMMA_BASE_URL}/events`);
  url.searchParams.set("closed", String(params.closed ?? false));
  url.searchParams.set("active", String(params.active ?? true));
  url.searchParams.set("order", params.order ?? "volume24hr");
  url.searchParams.set("ascending", String(params.ascending ?? false));
  if (typeof params.limit === "number") url.searchParams.set("limit", String(params.limit));
  if (typeof params.offset === "number") url.searchParams.set("offset", String(params.offset));
  if (params.tag_slug) url.searchParams.set("tag_slug", params.tag_slug);

  return await fetchJson<GammaEvent[]>(url.toString(), {
    next: { revalidate: 30 },
  });
}

export async function getEvent(eventId: string) {
  return await fetchJson<GammaEvent>(`${GAMMA_BASE_URL}/events/${eventId}`, {
    next: { revalidate: 30 },
  });
}

/**
 * Fetch a single event by its human-readable slug (the segment Polymarket uses
 * in URLs, e.g. `who-will-be-confirmed-as-fed-chair`).
 *
 * Gamma API has no dedicated `/events/by-slug/...` endpoint, but the list
 * endpoint accepts a `slug` query parameter and returns an array filtered by
 * that slug (typically length 0 or 1). We treat length 0 as "not found".
 */
export async function getEventBySlug(
  slug: string,
  options?: ApiFetchOptions
): Promise<GammaEvent | null> {
  const url = new URL(`${GAMMA_BASE_URL}/events`);
  url.searchParams.set("slug", slug);

  // Default path (SSR): use Next data cache with a short revalidate window.
  // Client callers (polling) can override with `cache: "no-store"` and/or
  // pass an `AbortSignal` to cancel the inflight request on unmount.
  const events = await fetchJson<GammaEvent[]>(url.toString(), {
    next: { revalidate: 30 },
    ...(options ?? {}),
  });

  return events[0] ?? null;
}

export type GetMarketsParams = {
  closed?: boolean;
  limit?: number;
  offset?: number;
  order?: string;
  ascending?: boolean;
  active?: boolean;
};

/**
 * Time window for CLOB prices-history.
 * Mirrors Polymarket UI time selector options.
 */
export type PriceHistoryInterval = "1h" | "6h" | "1d" | "1w" | "1m" | "max";

export type PricePoint = {
  /** Unix seconds. */
  t: number;
  /** Probability in 0..1. */
  p: number;
};

/**
 * Reasonable defaults for chart granularity per interval. Lower = denser data
 * (minutes per data point). These match how Polymarket's own UI queries CLOB.
 */
const DEFAULT_FIDELITY: Record<PriceHistoryInterval, number> = {
  "1h": 1,
  "6h": 5,
  "1d": 10,
  "1w": 60,
  "1m": 180,
  max: 360,
};

/**
 * Fetch price history for a single CLOB outcome token (one side of a market,
 * e.g. the "Yes" token). `tokenId` comes from `GammaMarket.clobTokenIds`
 * (a JSON array string; index 0 = first outcome, index 1 = second).
 */
export async function getPricesHistory(
  tokenId: string,
  interval: PriceHistoryInterval = "1w",
  fidelity?: number
): Promise<PricePoint[]> {
  const url = new URL(`${CLOB_BASE_URL}/prices-history`);
  url.searchParams.set("market", tokenId);
  url.searchParams.set("interval", interval);
  url.searchParams.set("fidelity", String(fidelity ?? DEFAULT_FIDELITY[interval]));

  const data = await fetchJson<{ history?: PricePoint[] }>(url.toString(), {
    next: { revalidate: 30 },
  });

  return Array.isArray(data.history) ? data.history : [];
}

export async function getMarkets(params: GetMarketsParams = {}) {
  const url = new URL(`${GAMMA_BASE_URL}/markets`);
  url.searchParams.set("closed", String(params.closed ?? false));
  url.searchParams.set("active", String(params.active ?? true));
  url.searchParams.set("order", params.order ?? "volume24hr");
  url.searchParams.set("ascending", String(params.ascending ?? false));
  if (typeof params.limit === "number") url.searchParams.set("limit", String(params.limit));
  if (typeof params.offset === "number") url.searchParams.set("offset", String(params.offset));

  return await fetchJson<GammaMarket[]>(url.toString(), {
    next: { revalidate: 30 },
  });
}

