"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { atom, useAtomValue } from "jotai";

import type { GammaEvent, GammaMarket } from "@/state/types/polymarket";
import { parseJsonArrayString, parseOutcomes } from "@/state/types/polymarket";
import { getPricesHistory, type PricePoint } from "@/lib/api/polymarket";
import { LineChart, type LineSeries } from "@/components/ui/molecules/LineChart";
import { LiveStatusChip } from "@/components/ui/molecules/LiveStatusChip";
import { useLiveClobSocket } from "@/hooks/useLiveClobSocket";
import { livePriceByMarketIdAtom } from "@/state/atoms/live-prices";
import { formatCompactUsd } from "@/lib/utils/format";

const SERIES_PALETTE = ["#8FB9FF", "#2D5BFF", "#F2C94C"];

type Track = {
  label: string;
  tokenId: string;
  marketId: string;
  outcomeIndex: number;
  outcomeCount: number;
  color: string;
};

function pickTokenId(market: GammaMarket, index: number): string | null {
  if (!market.clobTokenIds) return null;
  const tokens = parseJsonArrayString(market.clobTokenIds).map(String);
  return tokens[index] ?? null;
}

function mergeLiveTail(historical: PricePoint[], live: number | null, updatedAtSec: number | null): PricePoint[] {
  if (live === null || updatedAtSec === null || !Number.isFinite(live)) return historical;
  const last = historical.at(-1);
  if (!last) return [{ t: updatedAtSec, p: live }];
  if (updatedAtSec <= last.t) return historical;
  const dt = updatedAtSec - last.t;
  const next = { t: updatedAtSec, p: live };
  if (dt < 3) {
    const copy = historical.slice(0, -1);
    copy.push(next);
    return copy;
  }
  return [...historical, next];
}

function shortenLabel(label: string): string {
  const trimmed = label.replace(/\?$/, "").trim();
  const paren = trimmed.match(/\(([^)]+)\)\s*$/);
  if (paren?.[1]) return paren[1].trim();
  return trimmed.length > 18 ? `${trimmed.slice(0, 18).trim()}…` : trimmed;
}

function fmtPct(p: number | null): string {
  if (p === null || !Number.isFinite(p)) return "—";
  return `${Math.round(p * 100)}%`;
}

function pickTracks(event: GammaEvent | null, fallbackMarket: GammaMarket | null): Track[] {
  const markets = (event?.markets?.length ? event.markets : fallbackMarket ? [fallbackMarket] : []) as GammaMarket[];
  if (!markets.length) return [];

  if (markets.length > 1) {
    const candidates = markets
      .map((m) => {
        const outcomes = parseOutcomes(m);
        const yesIdx = outcomes.findIndex((o) => o.name === "Yes");
        if (yesIdx === -1) return null;
        const tokenId = pickTokenId(m, yesIdx);
        if (!tokenId) return null;
        return {
          label: m.question,
          tokenId,
          marketId: m.id,
          outcomeIndex: yesIdx,
          outcomeCount: outcomes.length || 2,
          price: outcomes[yesIdx]?.price ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.price - a.price)
      .slice(0, 3);

    return candidates.map((c, i) => ({
      label: shortenLabel(c.label),
      tokenId: c.tokenId,
      marketId: c.marketId,
      outcomeIndex: c.outcomeIndex,
      outcomeCount: c.outcomeCount,
      color: SERIES_PALETTE[i % SERIES_PALETTE.length]!,
    }));
  }

  const m = markets[0]!;
  const outcomes = parseOutcomes(m);
  const tokenIds = m.clobTokenIds ? parseJsonArrayString(m.clobTokenIds).map(String) : [];
  const pairs = outcomes
    .map((o, i) => {
      const tokenId = tokenIds[i];
      if (!tokenId) return null;
      return { label: o.name, tokenId, outcomeIndex: i, price: o.price };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.price - a.price)
    .slice(0, 3);

  return pairs.map((p, i) => ({
    label: p.label,
    tokenId: p.tokenId,
    marketId: m.id,
    outcomeIndex: p.outcomeIndex,
    outcomeCount: outcomes.length || tokenIds.length || 2,
    color: SERIES_PALETTE[i % SERIES_PALETTE.length]!,
  }));
}

function NewsRow({ source, age, title }: { source: string; age: string; title: string }) {
  return (
    <div className="flex gap-2.5">
      <span className="mt-[2px] h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-200 dark:bg-neutral-100/30" aria-hidden />
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[11px] text-text-tertiary">
          <span className="truncate">{source}</span>
          <span className="opacity-60">·</span>
          <span className="shrink-0">{age}</span>
        </div>
        <div className="mt-0.5 line-clamp-2 text-[13px] text-text-secondary">{title}</div>
      </div>
    </div>
  );
}

export function HomeFeaturedMarketCard({ event, market }: { event: GammaEvent | null; market: GammaMarket | null }) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const tracks = useMemo(() => pickTracks(event, market), [event, market]);
  const subs = useMemo(
    () =>
      tracks.map((t) => ({
        assetId: t.tokenId,
        marketId: t.marketId,
        outcomeIndex: t.outcomeIndex,
        outcomeCount: t.outcomeCount,
      })),
    [tracks]
  );
  useLiveClobSocket(subs);

  // IMPORTANT: Don't call hooks in loops. Aggregate all live atoms into a single
  // derived atom so this component stays hook-safe while still reacting to WS
  // updates for every tracked market.
  const liveByTrackAtom = useMemo(
    () =>
      atom((get) => tracks.map((t) => get(livePriceByMarketIdAtom(t.marketId)))),
    [tracks]
  );
  const liveValues = useAtomValue(liveByTrackAtom);

  const [historyByToken, setHistoryByToken] = useState<Record<string, PricePoint[]>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tracks.length) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const entries = await Promise.all(
          tracks.map(async (t) => {
            try {
              const h = await getPricesHistory(t.tokenId, "1w");
              return [t.tokenId, h] as const;
            } catch {
              return [t.tokenId, [] as PricePoint[]] as const;
            }
          })
        );
        if (!cancelled) setHistoryByToken(Object.fromEntries(entries));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tracks]);

  const series: LineSeries[] = useMemo(() => {
    return tracks
      .map((t, i) => {
        const live = liveValues[i];
        const liveP = live?.outcomePrices?.[t.outcomeIndex];
        const livePrice = Number.isFinite(liveP as number) ? (liveP as number) : null;
        const liveUpdatedAt = live?.updatedAt ?? null;
        const historical = historyByToken[t.tokenId] ?? [];
        const points = mergeLiveTail(historical, livePrice, liveUpdatedAt);
        return { id: t.tokenId, label: t.label, color: t.color, points } satisfies LineSeries;
      })
      .filter((s) => s.points.length > 0);
  }, [tracks, historyByToken, liveValues]);

  const leftRows = series.slice(0, 3).map((s) => ({
    id: s.id,
    label: s.label,
    p: s.points.at(-1)?.p ?? null,
    color: s.color,
  }));

  const title = event?.title ?? market?.question ?? "Featured market";
  const href = event ? `/event/${event.slug}` : "/events";
  const iconUrl = event?.icon ?? market?.icon ?? market?.image ?? event?.image ?? null;
  const vol = market?.volume ?? event?.volume ?? null;

  const endsText = (() => {
    const endDate = market?.endDate ?? event?.markets?.[0]?.endDate;
    if (!endDate) return null;
    const d = new Date(endDate);
    if (Number.isNaN(d.getTime())) return null;
    return `Ends ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  })();

  // use nowMs so the component keeps re-rendering like the old design stage (even if not shown everywhere)
  void nowMs;

  return (
    <div className="h-fit overflow-hidden rounded-[18px] border border-blue-600/10 bg-surface-1 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)] shadow-blue-500/7 dark:border-border dark:shadow-none lg:relative lg:flex-1 lg:max-h-[500px] lg:min-h-[min(480px,60vh)] lg:h-auto">
      <div className="absolute inset-0 overflow-hidden" />

      <div className="relative flex h-full flex-col gap-4 p-6 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            {iconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={iconUrl} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" loading="lazy" />
            ) : (
              <div className="h-10 w-10 shrink-0 rounded-md bg-neutral-50 dark:bg-neutral-100/20" />
            )}

            <div className="min-w-0">
              <div className="text-[13px] font-medium text-text-secondary">Trending</div>
              <Link href={href} className="mt-1 block">
                <div className="line-clamp-2 text-[20px] font-semibold leading-[1.15] tracking-tight text-text-primary hover:underline">
                  {title}
                </div>
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Copy link"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-neutral-50 hover:text-text-primary dark:hover:bg-neutral-100/20"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path
                  d="M7.5 9.75 6.75 10.5a3 3 0 0 1-4.243-4.243l2.25-2.25A3 3 0 0 1 9 5.25l-.75.75"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.5 8.25 11.25 7.5a3 3 0 0 1 4.243 4.243l-2.25 2.25A3 3 0 0 1 9 12.75l.75-.75"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Bookmark"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-neutral-50 hover:text-text-primary dark:hover:bg-neutral-100/20"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path
                  d="M13.5 15.75 9 12.75l-4.5 3V4.5A1.5 1.5 0 0 1 6 3h6a1.5 1.5 0 0 1 1.5 1.5v11.25Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-5 flex flex-col">
            <ul className="flex flex-col">
              {leftRows.length ? (
                leftRows.map((r, i) => (
                  <li
                    key={r.id}
                    className={`flex items-center justify-between py-4 text-[14px] ${
                      i === 0 ? "" : "border-t border-border/30"
                    }`}
                  >
                    <span className="min-w-0 truncate text-text-secondary">{r.label}</span>
                    <span className="ml-3 shrink-0 text-[20px] font-semibold tabular-nums text-text-primary">
                      {fmtPct(r.p)}
                    </span>
                  </li>
                ))
              ) : (
                <li className="py-4 text-[13px] text-text-tertiary">No outcomes yet.</li>
              )}
            </ul>

            <div className="mt-4 flex flex-col gap-4">
              <NewsRow source="Reuters" age="3d ago" title="Pakistan PM welcomes US-Iran ceasefire extension" />
              <NewsRow source="WSJ" age="5d ago" title="Trump Says Iran Talks Are On, Sparking Push to Bridge Gaping Divides" />
              <NewsRow source="The Washington Post" age="1d ago" title="The latest on US-Iran talks" />
            </div>
          </div>

          <div className="col-span-7">
            <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-2 px-0 text-[12px] text-text-secondary">
              {leftRows.map((r) => (
                <span key={`legend-${r.id}`} className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
                  <span className="font-medium">{r.label}</span>
                  <span className="tabular-nums text-text-tertiary">{fmtPct(r.p)}</span>
                </span>
              ))}
            </div>

            <div className="relative h-[320px] w-full">
              {loading && !series.length ? (
                <div className="flex h-full items-center justify-center text-[13px] text-text-tertiary">Loading chart…</div>
              ) : (
                <LineChart series={series} height={320} className="h-full w-full" xTickCount={5} />
              )}

              <div className="pointer-events-none absolute bottom-1 right-2 flex items-center gap-2 text-[12px] text-text-tertiary">
                {endsText ? <span>{endsText}</span> : null}
                {endsText ? <span className="opacity-60">·</span> : null}
                <span className="inline-flex items-center gap-1.5 opacity-80">
                  <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
                    <path
                      d="M2.25 15.75V5.25C2.25 4.42157 2.92157 3.75 3.75 3.75H14.25C15.0784 3.75 15.75 4.42157 15.75 5.25V15.75L9 12.75L2.25 15.75Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Polymarket</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-[12px] text-text-secondary">
          <span>{vol !== null ? `${formatCompactUsd(vol)} Vol.` : "$— Vol."}</span>
          <LiveStatusChip className="ml-auto" />
        </div>
      </div>
    </div>
  );
}

