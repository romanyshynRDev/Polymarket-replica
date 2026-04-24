import { atom } from "jotai";
import type { PriceHistoryInterval } from "@/lib/api/polymarket";

/**
 * Currently selected time window for the price chart.
 * Kept as an atom so the time-selector and the chart stay in sync without
 * lifting state up to the page component.
 */
export const chartIntervalAtom = atom<PriceHistoryInterval>("1w");

/**
 * Which market row in the outcomes accordion is currently expanded.
 * `null` means all collapsed. Only one row is ever expanded at a time.
 */
export const expandedMarketIdAtom = atom<string | null>(null);

/**
 * Which market is currently "active" — i.e. its token is used to drive the
 * top-level chart. For binary events (1 market) this is the only market.
 * For multi-outcome events we default to the first and let the user switch
 * by clicking a row. `null` = event has no markets.
 */
export const activeMarketIdAtom = atom<string | null>(null);

export type ActiveTab = "rules" | "context";

export const activeRulesTabAtom = atom<ActiveTab>("rules");
