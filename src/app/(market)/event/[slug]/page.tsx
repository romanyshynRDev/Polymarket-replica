import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getEventBySlug } from "@/lib/api/polymarket";
import { CommentsSection } from "@/components/features/event-detail/CommentsSection";
import { EventHeader } from "@/components/features/event-detail/EventHeader";
import { LivePriceSubscriber } from "@/components/features/event-detail/LivePriceSubscriber";
import { OutcomesAccordion } from "@/components/features/event-detail/OutcomesAccordion";
import { PriceChartSection } from "@/components/features/event-detail/PriceChartSection";
import { RulesContextTabs } from "@/components/features/event-detail/RulesContextTabs";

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
    <div className="mx-auto w-full max-w-[938px] px-4 pb-24 pt-4 lg:px-6 lg:pt-6">
      <nav aria-label="Breadcrumb" className="mb-3">
        <Link
          href="/events"
          className="inline-flex items-center gap-1 text-[13px] text-text-secondary transition hover:text-text-primary"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path
              d="M10 12L6 8l4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          All markets
        </Link>
      </nav>

      <EventHeader event={event} />
      <PriceChartSection event={event} />
      <OutcomesAccordion event={event} />
      <RulesContextTabs event={event} />
      <CommentsSection />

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
