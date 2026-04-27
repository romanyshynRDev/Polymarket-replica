import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";
import { getMarkets } from "@/lib/api/polymarket";
import MarketLayout from "./(market)/layout";
import { HomeMarketsWithMore } from "@/components/features/home/HomeMarketsWithMore";
import { HomeFeaturedCarousel } from "@/components/features/home/HomeFeaturedCarousel";
import { HomeBreakingNews } from "@/components/features/home/HomeBreakingNews";
import { HomeHotTopics } from "@/components/features/home/HomeHotTopics";

export default function Home() {
  return <HomePage />;
}

export const revalidate = 30;

async function HomePage() {
  const EVENTS_LIMIT = 36;
  const MARKETS_LIMIT = 250;

  const markets = await getMarkets({ closed: false, limit: MARKETS_LIMIT });
  const initialEvents = buildOrderedEventsFromMarkets(markets).slice(0, EVENTS_LIMIT);
  // Revert to the earlier state (before dedupe fix): featured items are market-ranked,
  // which can include multiple markets from the same event (duplicates in pills).
  const featuredItems = markets
    .filter((m) => m.events?.[0])
    .slice(0, 10)
    .map((m) => {
      const parent = m.events?.[0] ?? null;
      const market = stripEventFromMarket(m);
      const event: GammaEvent | null = parent ? ({ ...parent, markets: [market] } satisfies GammaEvent) : null;
      return { event, market };
    });

  return (
    <MarketLayout>
      <div className="flex flex-col">
        <div className="flex w-full flex-col px-4 lg:mx-auto lg:mb-3 lg:max-w-[1350px] lg:px-6">
          <div className="flex w-full flex-row items-stretch gap-8 pt-0 lg:pt-6">
            <section className="flex w-full flex-row items-stretch gap-8 pt-0 lg:pt-6">
              <HomeFeaturedCarousel items={featuredItems} />

              <div className="hidden w-[360px] shrink-0 flex-col gap-8 lg:flex">
                <HomeBreakingNews />
                <HomeHotTopics />
              </div>
            </section>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1350px] px-4 pb-16 pt-6 lg:px-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-text-primary">All markets</h2>
          </div>
          <HomeMarketsWithMore allEvents={initialEvents} />
        </main>
      </div>
    </MarketLayout>
  );
}

function stripEventFromMarket(m: GammaMarket): GammaMarket {
  const { events, ...rest } = m;
  return rest;
}

function buildOrderedEventsFromMarkets(markets: GammaMarket[]): GammaEvent[] {
  const byEventId = new Map<string, GammaEvent>();
  const orderedEvents: GammaEvent[] = [];

  for (const m of markets) {
    const parent = m.events?.[0];
    if (!parent) continue;

    const market: GammaMarket = stripEventFromMarket(m);

    const existing = byEventId.get(parent.id);
    if (existing) {
      existing.markets = [...(existing.markets ?? []), market];
      continue;
    }

    const created: GammaEvent = { ...parent, markets: [market] };
    byEventId.set(parent.id, created);
    orderedEvents.push(created);
  }

  return orderedEvents;
}

