import { fetchJson } from "./http";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";

const GAMMA_BASE_URL = "https://gamma-api.polymarket.com";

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

export type GetMarketsParams = {
  closed?: boolean;
  limit?: number;
  offset?: number;
  order?: string;
  ascending?: boolean;
  active?: boolean;
};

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

