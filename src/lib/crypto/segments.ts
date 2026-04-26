import type { GammaEvent } from "@/state/types/polymarket";

export type CryptoSegment =
  | "all"
  | "5M"
  | "15M"
  | "1H"
  | "4H"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "pre-market"
  | "etf"
  | "bitcoin"
  | "ethereum"
  | "solana"
  | "xrp"
  | "dogecoin"
  | "bnb"
  | "microstrategy";

const PATH_MAP: Record<string, CryptoSegment> = {
  "": "all",
  "5m": "5M",
  "5M": "5M",
  "15m": "15M",
  "15M": "15M",
  hourly: "1H",
  "1h": "1H",
  "1H": "1H",
  "4hour": "4H",
  "4h": "4H",
  "4H": "4H",
  daily: "daily",
  weekly: "weekly",
  monthly: "monthly",
  yearly: "yearly",
  "pre-market": "pre-market",
  etf: "etf",
  bitcoin: "bitcoin",
  ethereum: "ethereum",
  solana: "solana",
  xrp: "xrp",
  dogecoin: "dogecoin",
  bnb: "bnb",
  microstrategy: "microstrategy",
};

export function parseCryptoPathSegment(raw: string | undefined): CryptoSegment {
  if (!raw) return "all";
  const key = raw.trim();
  const mapped = PATH_MAP[key] ?? PATH_MAP[key.toLowerCase()];
  return mapped ?? "all";
}

export function isKnownCryptoPathSegment(raw: string | undefined): boolean {
  if (!raw) return true;
  const key = raw.trim();
  return Boolean(PATH_MAP[key] ?? PATH_MAP[key.toLowerCase()]);
}

function tagSlugs(event: GammaEvent): Set<string> {
  return new Set((event.tags ?? []).map((t) => t.slug).filter(Boolean) as string[]);
}

function haystack(event: GammaEvent): string {
  return `${event.title}\n${event.slug}`.toLowerCase();
}

/**
 * Client-side filter mirroring Polymarket `/crypto/...` sidebar buckets.
 * Uses Gamma `tags[].slug` where available, with small title/slug fallbacks.
 */
export function eventMatchesSegment(event: GammaEvent, segment: CryptoSegment): boolean {
  if (segment === "all") return true;

  const tags = tagSlugs(event);
  const text = haystack(event);

  const byTag: Partial<Record<CryptoSegment, string>> = {
    "5M": "5M",
    "1H": "1H",
    daily: "daily",
    weekly: "weekly",
    monthly: "monthly",
    yearly: "yearly",
    "pre-market": "pre-market",
    etf: "etf",
    bitcoin: "bitcoin",
    ethereum: "ethereum",
    solana: "solana",
    xrp: "xrp",
    dogecoin: "dogecoin",
    bnb: "bnb",
    microstrategy: "microstrategy",
  };

  const primary = byTag[segment];
  if (primary && tags.has(primary)) return true;

  if (segment === "xrp" && (tags.has("ripple") || /\bxrp\b/i.test(event.title))) return true;

  if (segment === "15M") {
    return (
      tags.has("15M") ||
      /\b15\s*min\b/i.test(event.title) ||
      /\b15m\b/i.test(event.slug) ||
      /\b15m\b/i.test(event.title)
    );
  }

  if (segment === "4H") {
    return tags.has("4H") || /\b4\s*h\b|\b4\s*hour/i.test(text);
  }

  if (segment === "1H" && !tags.has("1H")) {
    return /\b1\s*h\b|\b1\s*hour|\bhourly\b/i.test(text);
  }

  return false;
}

export type CryptoTab = "all" | "updown" | "abovebelow" | "pricerange" | "hitprice";

export function eventMatchesTab(event: GammaEvent, tab: CryptoTab): boolean {
  if (tab === "all") return true;

  const tags = tagSlugs(event);
  const text = haystack(event);

  if (tab === "updown") {
    if (tags.has("up-or-down")) return true;
    return /\bup\s+or\s+down\b|\bupdown\b/i.test(text);
  }

  if (tab === "abovebelow") {
    return (
      /\babove\b/i.test(event.title) ||
      /\bbelow\b/i.test(event.title) ||
      /___/i.test(event.title)
    );
  }

  if (tab === "pricerange") {
    return (
      /\bprice on\b/i.test(event.title) ||
      /\bbetween\b/i.test(event.title) ||
      /\d+\s*-\s*\d+/.test(event.title)
    );
  }

  if (tab === "hitprice") {
    if (tags.has("hit-price") || tags.has("hit-first")) return true;
    return /\bwhat price will\b|\bhit\b.*\?/i.test(event.title);
  }

  return true;
}

/**
 * Earliest `endDate` among open markets on the event (Gamma puts deadlines on
 * `markets[]`). Used to sort crypto cards like Polymarket: soonest resolution first.
 */
export function getEventRelevanceEndTs(event: GammaEvent): number | null {
  const markets = event.markets ?? [];
  const openEnds: number[] = [];
  for (const m of markets) {
    if (m.closed === true) continue;
    if (!m.endDate) continue;
    const t = Date.parse(m.endDate);
    if (Number.isFinite(t)) openEnds.push(t);
  }
  if (openEnds.length > 0) return Math.min(...openEnds);

  const anyEnds: number[] = [];
  for (const m of markets) {
    if (!m.endDate) continue;
    const t = Date.parse(m.endDate);
    if (Number.isFinite(t)) anyEnds.push(t);
  }
  return anyEnds.length ? Math.min(...anyEnds) : null;
}

/**
 * Crypto grid order: upcoming deadlines soonest first, then past/missing dates
 * (volume as tie-break among peers).
 */
export function sortCryptoEventsByRelevance(events: GammaEvent[], nowMs: number = Date.now()): GammaEvent[] {
  return [...events].sort((a, b) => {
    const ta = getEventRelevanceEndTs(a);
    const tb = getEventRelevanceEndTs(b);

    const rank = (t: number | null): 0 | 1 | 2 => {
      if (t === null || !Number.isFinite(t)) return 2;
      if (t < nowMs) return 1;
      return 0;
    };

    const ra = rank(ta);
    const rb = rank(tb);
    if (ra !== rb) return ra - rb;

    if (ra === 0 && ta !== null && tb !== null && ta !== tb) return ta - tb;
    if (ra === 1 && ta !== null && tb !== null && ta !== tb) return tb - ta;

    const va = a.volume24hr ?? a.volume ?? 0;
    const vb = b.volume24hr ?? b.volume ?? 0;
    return vb - va;
  });
}

export function filterCryptoEvents(
  events: GammaEvent[],
  segment: CryptoSegment,
  tab: CryptoTab,
  search: string
): GammaEvent[] {
  const q = search.trim().toLowerCase();
  const filtered = events.filter((e) => {
    if (!eventMatchesSegment(e, segment)) return false;
    if (!eventMatchesTab(e, tab)) return false;
    if (q && !haystack(e).includes(q)) return false;
    return true;
  });
  return sortCryptoEventsByRelevance(filtered);
}

export function countSegment(events: GammaEvent[], segment: CryptoSegment): number {
  if (segment === "all") return events.length;
  return events.filter((e) => eventMatchesSegment(e, segment)).length;
}
