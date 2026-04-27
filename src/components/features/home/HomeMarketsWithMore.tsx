"use client";

import { useState } from "react";
import type { GammaEvent } from "@/state/types/polymarket";
import { EventsContainer } from "@/components/features/events/EventsContainer";
import { RegisterPromptDialog } from "./RegisterPromptDialog";

const PAGE_SIZE = 21;

type Props = {
  allEvents: GammaEvent[];
};

export function HomeMarketsWithMore({ allEvents }: Props) {
  const [registerOpen, setRegisterOpen] = useState(false);
  const visibleEvents = allEvents.slice(0, PAGE_SIZE);
  const canShowMoreGate = allEvents.length > PAGE_SIZE;

  return (
    <>
      <EventsContainer initialEvents={visibleEvents} />
      {canShowMoreGate ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="inline-flex h-10 w-fit cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 px-4 text-[14px] font-semibold text-text-primary transition hover:bg-neutral-50"
          >
            Show more markets
          </button>
        </div>
      ) : null}
      <RegisterPromptDialog open={registerOpen} onOpenChange={setRegisterOpen} />
    </>
  );
}
