"use client";

import Link from "next/link";

type Topic = { id: string; label: string; volume: string; href: string };

const TOPICS: Topic[] = [
  { id: "t1", label: "Brazil", volume: "$17M today", href: "/events" },
  { id: "t2", label: "Lula", volume: "$3M today", href: "/events" },
  { id: "t3", label: "Lakers", volume: "$10M today", href: "/events" },
  { id: "t4", label: "Sinner", volume: "$3M today", href: "/events" },
  { id: "t5", label: "Elei", volume: "$21M today", href: "/events" },
];

export function HomeHotTopics() {
  return (
    <section aria-label="Hot topics" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold text-text-primary">Hot topics</h2>
        <Link href="/events" className="text-[12px] text-text-tertiary hover:text-text-secondary">
          View all
        </Link>
      </div>

      <ol className="flex flex-col gap-2">
        {TOPICS.map((t, idx) => (
          <li key={t.id}>
            <Link
              href={t.href}
              className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-100/20"
            >
              <span className="flex items-center gap-3">
                <span className="w-4 text-[12px] tabular-nums text-text-tertiary">{idx + 1}</span>
                <span className="text-[12.5px] text-text-secondary hover:text-text-primary">{t.label}</span>
              </span>
              <span className="text-[12px] tabular-nums text-text-tertiary">{t.volume}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

