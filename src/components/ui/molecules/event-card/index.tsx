"use client";

import { memo } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { detectCardVariant } from "./detect-variant";
import { MultiOutcomeContent } from "./MultiOutcomeContent";
import { BinaryContent } from "./BinaryContent";
import { VersusContent } from "./VersusContent";

export const EventCard = memo(function EventCard({ event }: { event: GammaEvent }) {
  const variant = detectCardVariant(event);

  return (
    <div className="group/card relative flex min-h-[180px] h-full flex-col justify-between overflow-hidden rounded-xl border border-transparent bg-neutral-0 dark:bg-neutral-50 dark:hover:bg-neutral-100 pt-3 shadow-md shadow-black/4 transition hover:-translate-y-px hover:shadow-md hover:shadow-black/8">
      {variant === "binary" && <BinaryContent event={event} />}
      {variant === "versus" && <VersusContent event={event} />}
      {variant === "multi-outcome" && <MultiOutcomeContent event={event} />}
    </div>
  );
});

