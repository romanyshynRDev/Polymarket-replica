import { fetchJson } from "./http";
import type { GammaEvent } from "@/state/types/polymarket";

const GAMMA_BASE_URL = "https://gamma-api.polymarket.com";

export type GetEventsParams = {
  closed?: boolean;
  limit?: number;
  offset?: number;
};

export async function getEvents(params: GetEventsParams = {}) {
  const url = new URL(`${GAMMA_BASE_URL}/events`);
  url.searchParams.set("closed", String(params.closed ?? false));
  if (typeof params.limit === "number") url.searchParams.set("limit", String(params.limit));
  if (typeof params.offset === "number") url.searchParams.set("offset", String(params.offset));

  // Server components can benefit from caching; callers can override if needed.
  return await fetchJson<GammaEvent[]>(url.toString(), {
    next: { revalidate: 30 },
  });
}

export async function getEvent(eventId: string) {
  return await fetchJson<GammaEvent>(`${GAMMA_BASE_URL}/events/${eventId}`, {
    next: { revalidate: 30 },
  });
}

