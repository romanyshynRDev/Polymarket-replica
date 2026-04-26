"use client";

import Link from "next/link";

type Item = {
  id: string;
  title: string;
  yesPct: number;
  deltaPct: number;
  href: string;
};

const ITEMS: Item[] = [
  { id: "1", title: "Will Ukraine re-enter Rodynske by April 30?", yesPct: 0.94, deltaPct: 0.89, href: "/events" },
  { id: "2", title: "Will there be exactly 2 major space weather events this week?", yesPct: 0.67, deltaPct: 0.58, href: "/events" },
  { id: "3", title: "Kevin Warsh confirmed as Fed Chair by May 15?", yesPct: 0.69, deltaPct: 0.42, href: "/events" },
];

function fmtPct(p: number) {
  return `${Math.round(p * 100)}%`;
}

export function HomeBreakingNews() {
  return (
    <section aria-label="Breaking news" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold text-text-primary">Breaking news</h2>
        <Link href="/events" className="text-[12px] text-text-tertiary hover:text-text-secondary">
          View all
        </Link>
      </div>

      <ol className="flex flex-col gap-3">
        {ITEMS.map((it, idx) => {
          const positive = it.deltaPct >= 0;
          return (
            <li key={it.id} className="flex items-start gap-3">
              <span className="mt-[2px] w-4 shrink-0 text-[12px] tabular-nums text-text-tertiary">{idx + 1}</span>
              <Link
                href={it.href}
                className="group flex min-w-0 flex-1 items-start justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-100/20"
              >
                <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-text-secondary group-hover:text-text-primary">
                  {it.title}
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span className="text-[13px] font-semibold tabular-nums text-text-primary">{fmtPct(it.yesPct)}</span>
                  <span className={`text-[11px] tabular-nums ${positive ? "text-green-600" : "text-red-500"}`}>
                    {positive ? "↗" : "↘"} {fmtPct(Math.abs(it.deltaPct))}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

