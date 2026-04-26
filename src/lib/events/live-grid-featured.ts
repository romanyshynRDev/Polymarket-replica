import { detectCardVariant } from "@/components/ui/molecules/event-card/detect-variant";
import type { GammaEvent } from "@/state/types/polymarket";
import { parseJsonArrayString } from "@/state/types/polymarket";

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Rough “how much is trading here” score for ranking grid cards.
 * Prefer 24h volume (event + primary market); fall back to all-time volume.
 */
export function eventLiveActivityScore(event: GammaEvent): number {
  const m0 = event.markets?.[0];
  const v24 = toNum(event.volume24hr) + toNum(m0?.volume24hr);
  if (v24 > 0) return v24;
  return toNum(event.volume) + toNum(m0?.volume);
}

/** Binary cards with two CLOB legs — same shape `TradeBubbleOverlay` + subscriber expect. */
export function eligibleForLiveTradeBubbles(event: GammaEvent): boolean {
  if (detectCardVariant(event) !== "binary") return false;
  const primary = event.markets?.[0];
  if (!primary?.clobTokenIds) return false;
  const tokenIds = parseJsonArrayString(primary.clobTokenIds).map(String);
  const outcomes = parseJsonArrayString(primary.outcomes).map(String);
  return outcomes.length >= 2 && Boolean(tokenIds[0] && tokenIds[1]);
}

/**
 * Top `limit` events by activity among cards that can render live trade bubbles.
 * Stable tie-break on `id` so ordering does not flap between renders.
 */
export function pickHotFeaturedEvents(events: GammaEvent[], limit: number): GammaEvent[] {
  if (limit <= 0) return [];
  const eligible = events.filter(eligibleForLiveTradeBubbles);
  if (eligible.length === 0) return [];

  return [...eligible]
    .sort((a, b) => {
      const d = eventLiveActivityScore(b) - eventLiveActivityScore(a);
      if (d !== 0) return d;
      return a.id.localeCompare(b.id);
    })
    .slice(0, limit);
}
