import { getMarkets } from "@/lib/api/polymarket";
import { EventsContainer } from "@/components/features/events/EventsContainer";
import { FeaturedMarketsCarousel } from "@/components/features/featured/FeaturedMarketsCarousel";
import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";

export const revalidate = 30;

export default async function EventsPage() {
  const EVENTS_LIMIT = 36;
  // Fetch more markets than we display so we can form 36 unique events
  // while preserving Polymarket's market-ranked order.
  const MARKETS_LIMIT = 250;

  const markets = await getMarkets({ closed: false, limit: MARKETS_LIMIT });

  // Polymarket Trending feed is ranked by markets (not events). We mirror that by
  // taking the market-ordered list, grouping markets back into their parent event,
  // and preserving order by first market appearance.
  const byEventId = new Map<string, GammaEvent>();
  const orderedEvents: GammaEvent[] = [];

  for (const m of markets) {
    const parent = m.events?.[0];
    if (!parent) continue;

    const market: GammaMarket = { ...m, events: undefined };

    const existing = byEventId.get(parent.id);
    if (existing) {
      existing.markets = [...(existing.markets ?? []), market];
      continue;
    }

    const created: GammaEvent = { ...parent, markets: [market] };
    byEventId.set(parent.id, created);
    orderedEvents.push(created);
  }

  const events = orderedEvents.slice(0, EVENTS_LIMIT);

  return (
    <div className="flex flex-col">
      <div className="flex w-full flex-col px-4 lg:mx-auto lg:mb-3 lg:max-w-[1350px] lg:px-6">
        <div className="flex w-full flex-row items-stretch gap-8 pt-0 lg:pt-6">
          <FeaturedMarketsCarousel />
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1350px] px-4 pb-16 pt-6 lg:px-6">
        <EventsContainer initialEvents={events} />
      </main>
    </div>
  );
}

