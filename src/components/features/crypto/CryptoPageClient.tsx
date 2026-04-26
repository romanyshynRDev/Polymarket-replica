"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { EventsGrid } from "@/components/ui/organisms/EventsGrid";
import { FeaturedLiveTradesSubscriber } from "@/components/features/events/FeaturedLiveTradesSubscriber";
import { cryptoTimeframeIcon } from "@/components/features/crypto/CryptoSidebarIcons";
import { CRYPTO_ASSET_NAV, CRYPTO_TIMEFRAME_NAV } from "@/components/features/crypto/crypto-nav";
import {
  countSegment,
  filterCryptoEvents,
  type CryptoSegment,
  type CryptoTab,
} from "@/lib/crypto/segments";
import { pickHotFeaturedEvents } from "@/lib/events/live-grid-featured";
import type { GammaEvent } from "@/state/types/polymarket";

const TABS: { id: CryptoTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "updown", label: "Up / Down" },
  { id: "abovebelow", label: "Above / Below" },
  { id: "pricerange", label: "Price Range" },
  { id: "hitprice", label: "Hit Price" },
];

const FEATURED_COUNT = 3;
const PAGE_SIZE = 21;

const SEARCH_INPUT_BG = "rgb(244, 245, 246)";

type Props = {
  allEvents: GammaEvent[];
  activeSegment: CryptoSegment;
  /** SSR fetch failed (e.g. DNS ENOTFOUND for gamma-api.polymarket.com). */
  loadError?: string | null;
};

function SidebarRow({
  href,
  label,
  count,
  active,
  image,
  leading,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
  image?: string;
  leading?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex w-full cursor-pointer flex-row items-center justify-between rounded-md px-3 py-3 hover:bg-neutral-50 ${
        active ? "bg-neutral-50" : "bg-transparent"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-row items-center gap-x-2.5">
        <div className="shrink-0 text-text-secondary [&_svg]:size-5 [&_svg]:block">
          {image ? (
            <Image src={image} alt={`${label} logo`} width={20} height={20} className="rounded-full" />
          ) : (
            leading
          )}
        </div>
        <p className="truncate text-[14px] font-semibold text-text-primary">{label}</p>
      </div>
      <div className="ml-2 shrink-0 text-[13px] font-semibold text-text-secondary">{count}</div>
    </Link>
  );
}

export function CryptoPageClient({ allEvents, activeSegment, loadError = null }: Props) {
  const [tab, setTab] = useState<CryptoTab>("all");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      const el = searchWrapRef.current;
      if (el && !el.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [searchOpen]);

  const counts = useMemo(() => {
    const map = new Map<CryptoSegment, number>();
    for (const row of [...CRYPTO_TIMEFRAME_NAV, ...CRYPTO_ASSET_NAV]) {
      map.set(row.segment, countSegment(allEvents, row.segment));
    }
    return map;
  }, [allEvents]);

  const filtered = useMemo(
    () => filterCryptoEvents(allEvents, activeSegment, tab, search),
    [allEvents, activeSegment, tab, search]
  );

  const slice = useMemo(() => filtered.slice(0, visible), [filtered, visible]);
  const hotFeatured = useMemo(() => pickHotFeaturedEvents(slice, FEATURED_COUNT), [slice]);
  const hotFeaturedIds = useMemo(() => new Set(hotFeatured.map((e) => e.id)), [hotFeatured]);
  const canShowMore = visible < filtered.length;

  return (
    <div className="flex w-full justify-center">
      <div className="flex w-full max-w-[1320px] gap-8 px-3">
        <aside
          className="no-scrollbar sticky top-32 z-1 hidden h-[calc(100vh-9rem)] w-[190px] shrink-0 flex-col overflow-y-auto py-5 lg:flex"
          aria-label="Crypto categories"
        >
          {CRYPTO_TIMEFRAME_NAV.map((row) => (
            <SidebarRow
              key={row.href}
              href={row.href}
              label={row.label}
              count={counts.get(row.segment) ?? 0}
              active={activeSegment === row.segment}
              leading={cryptoTimeframeIcon(row.segment)}
            />
          ))}
          <div className="mb-2 w-full border-b border-neutral-100 pb-2" />
          {CRYPTO_ASSET_NAV.map((row) => (
            <SidebarRow
              key={row.href}
              href={row.href}
              label={row.label}
              count={counts.get(row.segment) ?? 0}
              active={activeSegment === row.segment}
              image={row.image}
            />
          ))}
        </aside>

        <div className="min-h-[calc(100vh-8rem)] w-full min-w-0 flex-1 pt-6 lg:pt-8">
          {loadError ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-900 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-100"
            >
              <p className="font-medium">Помилка завантаження</p>
              <p className="mt-1 text-red-800 dark:text-red-200/90">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 inline-flex h-9 items-center rounded-md bg-red-600 px-3 text-[13px] font-semibold text-white transition hover:bg-red-700"
              >
                Оновити сторінку
              </button>
            </div>
          ) : null}

          <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden">
            {[...CRYPTO_TIMEFRAME_NAV, ...CRYPTO_ASSET_NAV].map((row) => {
              const on = activeSegment === row.segment;
              return (
                <Link
                  key={`m-${row.href}`}
                  href={row.href}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                    on
                      ? "border-brand-500 bg-brand-500/10 text-brand-500"
                      : "border-neutral-100 bg-neutral-0 text-text-secondary hover:border-neutral-200"
                  }`}
                >
                  {row.label}
                </Link>
              );
            })}
          </div>

          <div className="mb-2 flex flex-wrap items-center gap-3 lg:gap-4">
            <h1 className="shrink-0 text-[20px] font-semibold tracking-tight text-text-primary lg:text-[20px]">
              Crypto
            </h1>
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="relative inline-flex h-9 items-center gap-1 rounded-lg bg-transparent p-1 text-[14px] font-medium">
                {TABS.map((t) => {
                  const on = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTab(t.id);
                        setVisible(PAGE_SIZE);
                      }}
                      className={`relative z-1 inline-flex h-full cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
                        on ? "text-brand-500" : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {on ? (
                        <span className="absolute inset-0 -z-1 rounded-md bg-brand-500/10" aria-hidden />
                      ) : null}
                      <span className="relative text-[14px] font-medium">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <div ref={searchWrapRef} className="flex items-center">
                {searchOpen ? (
                  <label className="relative flex items-center">
                    <span className="sr-only">Search crypto markets</span>
                    <input
                      ref={searchInputRef}
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setVisible(PAGE_SIZE);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          setSearchOpen(false);
                        }
                      }}
                      onBlur={() => {
                        if (!search.trim()) setSearchOpen(false);
                      }}
                      placeholder="Search"
                      autoComplete="off"
                      style={{ backgroundColor: SEARCH_INPUT_BG }}
                      className="h-10 w-[min(100vw-8rem,16rem)] rounded-md border-0 py-1 pl-9 pr-3 text-sm text-text shadow-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 sm:w-48 lg:w-56"
                    />
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary">
                      <IconSearch />
                    </span>
                  </label>
                ) : (
                  <button
                    type="button"
                    aria-label="Search crypto markets"
                    onClick={() => setSearchOpen(true)}
                    className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition hover:bg-neutral-50 hover:text-text-primary"
                  >
                    <IconSearch />
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Toggle filters"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-neutral-50"
              >
                <IconSliders />
              </button>
            </div>
          </div>

          <div className="relative px-0 pb-10 pt-1 lg:px-0">
            <EventsGrid
              events={slice}
              featuredCount={FEATURED_COUNT}
              featuredEventIds={hotFeaturedIds}
              gridClassName="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3"
            />
            {!loadError && slice.length > 0 ? (
              <FeaturedLiveTradesSubscriber
                events={slice}
                maxEvents={FEATURED_COUNT}
                streamEvents={hotFeatured}
              />
            ) : null}

            {canShowMore ? (
              <div className="flex w-full justify-center py-4">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="inline-flex h-10 w-fit cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 px-4 text-[14px] font-semibold text-text-primary transition hover:bg-neutral-50"
                >
                  Show more markets
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Polymarket-style thin magnifier, handle toward bottom-right. */
function IconSearch() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <circle
        cx="8.75"
        cy="8.75"
        r="4.65"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.35 12.35 17.25 17.25"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Polymarket-style filter: two tracks; knob on the right (top) and left (bottom),
 * thin stroke, hollow circles.
 */
function IconSliders() {
  const sw = 1.25;
  const c = "currentColor";
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <title>Filters</title>
      {/* Top track — knob right */}
      <line x1="2" y1="7" x2="11.25" y2="7" stroke={c} strokeWidth={sw} strokeLinecap="round" />
      <circle cx="14.25" cy="7" r="2.1" stroke={c} strokeWidth={sw} fill="none" />
      <line x1="16.35" y1="7" x2="18" y2="7" stroke={c} strokeWidth={sw} strokeLinecap="round" />
      {/* Bottom track — knob left */}
      <line x1="2" y1="13" x2="5.75" y2="13" stroke={c} strokeWidth={sw} strokeLinecap="round" />
      <circle cx="8.75" cy="13" r="2.1" stroke={c} strokeWidth={sw} fill="none" />
      <line x1="11.65" y1="13" x2="18" y2="13" stroke={c} strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

