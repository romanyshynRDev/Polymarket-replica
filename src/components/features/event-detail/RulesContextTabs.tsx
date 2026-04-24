"use client";

import { useAtom } from "jotai";
import type { GammaEvent } from "@/state/types/polymarket";
import { activeRulesTabAtom, type ActiveTab } from "@/state/atoms/event-detail";

const TABS: { value: ActiveTab; label: string }[] = [
  { value: "rules", label: "Rules" },
  { value: "context", label: "Context" },
];

/**
 * Secondary content below the outcomes list. Mirrors Polymarket's
 * Rules / Context tab layout. The Gamma API only gives us a single long
 * `description` field, so "Rules" shows that and "Context" stays as a
 * placeholder until we have richer data.
 */
export function RulesContextTabs({ event }: { event: GammaEvent }) {
  const [activeTab, setActiveTab] = useAtom(activeRulesTabAtom);

  return (
    <section className="mt-8" aria-label="Event details">
      <div role="tablist" aria-label="Details" className="flex items-center gap-6 border-b border-border">
        {TABS.map((tab) => {
          const active = tab.value === activeTab;
          return (
            <button
              key={tab.value}
              id={`tab-${tab.value}`}
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${tab.value}`}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={[
                "relative -mb-px inline-flex h-10 cursor-pointer items-center px-1 text-[14px] font-semibold transition",
                active
                  ? "text-text-primary"
                  : "text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              {tab.label}
              {active ? (
                <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-t-full bg-text-primary" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id="panel-rules"
        role="tabpanel"
        aria-labelledby="tab-rules"
        hidden={activeTab !== "rules"}
        className="pt-4 text-[14px] leading-relaxed text-text-secondary"
      >
        {event.description ? (
          <p className="whitespace-pre-line">{event.description}</p>
        ) : (
          <p className="text-text-tertiary">No rules provided for this event.</p>
        )}
      </div>

      <div
        id="panel-context"
        role="tabpanel"
        aria-labelledby="tab-context"
        hidden={activeTab !== "context"}
        className="pt-4 text-[14px] leading-relaxed text-text-secondary"
      >
        <p className="text-text-tertiary">
          Additional context will appear here when available.
        </p>
      </div>
    </section>
  );
}
