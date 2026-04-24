export function formatCompactUsd(value?: number) {
  if (!value || !Number.isFinite(value)) return "$0";

  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  const fmt = (n: number) => {
    const rounded = Math.round(n * 10) / 10;
    return rounded % 1 === 0 ? String(Math.trunc(rounded)) : rounded.toFixed(1);
  };

  if (abs >= 1_000_000_000) return `${sign}$${fmt(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}$${fmt(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}$${fmt(abs / 1_000)}K`;
  return `${sign}$${fmt(abs)}`;
}

export function formatPercent(price: number, digits: number = 0) {
  return `${(price * 100).toFixed(digits)}%`;
}

/** Parse a JSON array string (Gamma quirks) into plain unknown[]. */
export function parseJsonArrayString(value: string | undefined): unknown[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
