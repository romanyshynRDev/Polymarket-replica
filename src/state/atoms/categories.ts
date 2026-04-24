import { atom } from "jotai";
import type { GammaEvent } from "@/state/types/polymarket";

export type CategorySlug = string | null;

/** null means "Trending" (default — no category filter). */
export const selectedCategoryAtom = atom<CategorySlug>(null);

/**
 * Cached events per category slug.
 * `null` key = trending (server-provided initial data).
 */
export const categoryEventsCache = atom<Map<CategorySlug, GammaEvent[]>>(new Map());
