"use client";

import type { PriceHistoryInterval } from "@/lib/api/polymarket";

const OPTIONS: { value: PriceHistoryInterval; label: string }[] = [
  { value: "1h", label: "1H" },
  { value: "6h", label: "6H" },
  { value: "1d", label: "1D" },
  { value: "1w", label: "1W" },
  { value: "1m", label: "1M" },
  { value: "max", label: "ALL" },
];

type Props = {
  value: PriceHistoryInterval;
  onChange: (value: PriceHistoryInterval) => void;
};

/** Segmented control mirroring Polymarket's chart time window picker. */
export function TimeIntervalSelector({ value, onChange }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Chart time range"
      className="inline-flex items-center gap-0.5 rounded-md bg-neutral-50 p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(opt.value)}
            className={[
              "inline-flex h-7 min-w-[40px] cursor-pointer items-center justify-center rounded-sm px-2 text-[12px] font-semibold transition duration-150",
              active
                ? "bg-neutral-0 text-text-primary shadow-sm shadow-black/5 dark:bg-neutral-100"
                : "text-text-secondary hover:text-text-primary",
            ].join(" ")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
