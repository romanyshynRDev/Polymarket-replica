import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getEventBySlug } from "@/lib/api/polymarket";
import { CommentsSection } from "@/components/features/event-detail/CommentsSection";
import { EventHeader } from "@/components/features/event-detail/EventHeader";
import { LivePriceSubscriber } from "@/components/features/event-detail/LivePriceSubscriber";
import { OutcomesAccordion } from "@/components/features/event-detail/OutcomesAccordion";
import { PriceChartSection } from "@/components/features/event-detail/PriceChartSection";
import { RulesContextTabs } from "@/components/features/event-detail/RulesContextTabs";
import { TradeWidget } from "@/components/features/event-detail/TradeWidget";

export const revalidate = 30;

type EventPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: `${event.title} — Polymarket`,
    description: event.description ?? undefined,
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) notFound();

  return (
    <div
      id="event-detail-container"
      className="mx-auto w-full max-w-[1350px] px-4 pb-24 pt-4 lg:px-6 lg:pt-6"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-6">
        <div className="min-w-0 w-full lg:w-[min(938px,calc(100vw-24px-24px-340px-24px))] lg:max-w-[938px]">
          <EventHeader event={event} />
          <PriceChartSection event={event} />
          <OutcomesAccordion event={event} />
          <RulesContextTabs event={event} />
          <CommentsSection />
        </div>

        <aside
          id="trade-widget"
          className="hidden w-full shrink-0 lg:block lg:w-[340px] lg:max-w-[340px] lg:sticky lg:top-[116px] lg:self-start"
          aria-label="Trade"
        >
          <TradeWidget event={event} />
        </aside>
      </div>

      {/*
        Opens a CLOB WebSocket for every tracked outcome token and runs a
        Gamma polling fallback. Rendered after the main content so the SSR
        markup is already visible — the subscriber just upgrades it with
        live data.
      */}
      <LivePriceSubscriber event={event} />
    </div>
  );
}
