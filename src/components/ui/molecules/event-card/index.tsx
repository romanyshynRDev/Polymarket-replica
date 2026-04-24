"use client";

import Link from "next/link";
import { memo } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { detectCardVariant } from "./detect-variant";
import { MultiOutcomeContent } from "./MultiOutcomeContent";
import { BinaryContent } from "./BinaryContent";
import { VersusContent } from "./VersusContent";

type Props = {
  event: GammaEvent;
  /**
   * When true the card opts into featured extras — currently the live
   * `+$X` trade bubbles that rise over the buy buttons. Only a handful of
   * cards should be featured at a time because each one implies an active
   * CLOB websocket subscription. Defaults to `false`.
   */
  featured?: boolean;
};

export const EventCard = memo(function EventCard({ event, featured = false }: Props) {
  const variant = detectCardVariant(event);
  const href = `/event/${event.slug}`;

  return (
    <div className="group/card relative flex min-h-[180px] h-full flex-col justify-between overflow-hidden rounded-xl border border-transparent bg-neutral-0 dark:bg-neutral-50 dark:hover:bg-neutral-100 pt-3 shadow-md shadow-black/4 transition hover:-translate-y-px hover:shadow-md hover:shadow-black/8">
      {/*
        Link-overlay pattern (same as Polymarket): an absolute anchor covers
        the entire card so the whole surface is clickable for mouse users.
        It is `aria-hidden` + `tabIndex={-1}` so assistive tech + keyboard
        users rely on the semantic title `<Link>` inside the content (which
        already points to the same URL), avoiding duplicate announcements.
        Inner interactive elements (title link, Buy Yes/No, bookmark/rewards
        buttons) are lifted via `relative z-10` so they still receive clicks
        and route to their own more-specific URLs.
      */}
      <Link
        href={href}
        aria-hidden
        tabIndex={-1}
        className="absolute inset-0 z-0"
      />

      {variant === "binary" && <BinaryContent event={event} featured={featured} />}
      {variant === "versus" && <VersusContent event={event} />}
      {variant === "multi-outcome" && <MultiOutcomeContent event={event} />}
    </div>
  );
});

