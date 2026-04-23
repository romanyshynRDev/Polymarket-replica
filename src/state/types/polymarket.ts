export type GammaTag = {
  id: string;
  label: string;
  slug: string;
  forceShow?: boolean;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  isCarousel?: boolean;
  requiresTranslation?: boolean;
};

export type GammaMarket = {
  id: string;
  question: string;
  slug: string;
  image?: string;
  icon?: string;
  startDate?: string;
  endDate?: string;
  active: boolean;
  closed: boolean;
  archived?: boolean;
  volume?: number;
  volume24hr?: number;
  /** JSON string like ["Yes","No"] */
  outcomes: string;
  /** JSON string like ["0.42","0.58"] */
  outcomePrices: string;
  /** JSON string array of token ids */
  clobTokenIds?: string;
  /** In `/markets` feed each market includes its parent event(s). */
  events?: Array<
    Pick<
      GammaEvent,
      | "id"
      | "ticker"
      | "slug"
      | "title"
      | "description"
      | "image"
      | "icon"
      | "active"
      | "closed"
      | "archived"
      | "new"
      | "featured"
      | "restricted"
      | "liquidity"
      | "volume"
      | "createdAt"
      | "updatedAt"
      | "volume24hr"
    >
  >;
};

export type GammaEvent = {
  id: string;
  slug: string;
  title: string;
  ticker?: string;
  description?: string;
  image?: string;
  icon?: string;
  active: boolean;
  closed: boolean;
  archived?: boolean;
  new?: boolean;
  restricted?: boolean;
  featured?: boolean;
  liquidity?: number;
  volume?: number;
  volume24hr?: number;
  createdAt?: string;
  updatedAt?: string;
  tags?: GammaTag[];
  markets?: GammaMarket[];
};

export type Outcome = {
  name: string;
  /** 0..1 */
  price: number;
};

export function parseJsonArrayString(value: string): unknown[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseOutcomes(market: Pick<GammaMarket, "outcomes" | "outcomePrices">): Outcome[] {
  const outcomes = parseJsonArrayString(market.outcomes).map(String);
  const prices = parseJsonArrayString(market.outcomePrices).map((p) => Number(p));

  return outcomes.map((name, idx) => ({
    name,
    price: Number.isFinite(prices[idx]) ? prices[idx] : 0,
  }));
}

