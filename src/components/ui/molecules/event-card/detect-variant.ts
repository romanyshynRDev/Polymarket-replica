import type { GammaEvent } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";

export type CardVariant = "multi-outcome" | "binary" | "versus";

const ESPORTS_TAGS = new Set([
  "esports",
  "dota-2",
  "dota2",
  "lol",
  "league-of-legends",
  "csgo",
  "cs2",
  "valorant",
  "overwatch",
]);

const VERSUS_OUTCOME_EXCLUSIONS = new Set(["yes", "no", "up", "down"]);

export function detectCardVariant(event: GammaEvent): CardVariant {
  const markets = event.markets ?? [];
  if (markets.length === 0) return "multi-outcome";

  const hasSportsTag = event.tags?.some((t) => ESPORTS_TAGS.has(t.slug?.toLowerCase() ?? ""));

  if (markets.length === 1) {
    const outcomes = parseOutcomes(markets[0]);

    if (outcomes.length === 2) {
      const names = outcomes.map((o) => o.name.toLowerCase());
      const allStandard = names.every((n) => VERSUS_OUTCOME_EXCLUSIONS.has(n));

      if (allStandard) return "binary";

      if (hasSportsTag) return "versus";

      return "binary";
    }

    if (outcomes.length === 2 && hasSportsTag) return "versus";
  }

  if (hasSportsTag && markets.length <= 2) {
    const firstMarket = markets[0];
    const outcomes = parseOutcomes(firstMarket);
    const names = outcomes.map((o) => o.name.toLowerCase());
    const nonStandard = names.some((n) => !VERSUS_OUTCOME_EXCLUSIONS.has(n));
    if (nonStandard) return "versus";
  }

  return "multi-outcome";
}

