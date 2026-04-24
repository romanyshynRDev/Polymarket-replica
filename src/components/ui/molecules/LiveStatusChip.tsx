"use client";

import { useAtomValue } from "jotai";

import { liveConnectionAtom } from "@/state/atoms/live-connection";

type Props = {
  /** Set by the page when the event is already resolved/closed. */
  isClosed?: boolean;
  /** Extra class on the wrapping pill. */
  className?: string;
};

/**
 * Tiny status badge that tells the user where the currently-shown price is
 * coming from. Four states:
 *
 *   - `Closed` — the event has resolved. No live updates are expected;
 *     this is the honest "nothing to wait for" signal.
 *   - `Live` — WebSocket is hot; prices update as trades happen.
 *   - `Delayed` — WebSocket is down / silent, so we're refreshing via a
 *     polling HTTP fallback every few seconds.
 *   - `Offline` — no transport is currently producing updates (initial
 *     connection hasn't landed yet, or the tab is hidden).
 *
 * Pure presentational: reads `liveConnectionAtom` and the passed
 * `isClosed` flag. Renders as a small pill styled like Polymarket's own
 * "LIVE" dot so it fits next to chart headlines.
 */
export function LiveStatusChip({ isClosed = false, className = "" }: Props) {
  const conn = useAtomValue(liveConnectionAtom);

  if (isClosed) {
    return (
      <Chip className={className} dotClass="bg-text-tertiary" label="Closed" tone="neutral" />
    );
  }

  if (conn.mode === "ws") {
    return (
      <Chip
        className={className}
        dotClass="bg-green-500 animate-pulse"
        label="Live"
        tone="success"
      />
    );
  }

  if (conn.mode === "polling") {
    return (
      <Chip
        className={className}
        dotClass="bg-yellow-500"
        label="Delayed"
        tone="warning"
      />
    );
  }

  return (
    <Chip
      className={className}
      dotClass="bg-text-tertiary"
      label="Offline"
      tone="neutral"
    />
  );
}

type Tone = "success" | "warning" | "neutral";

function Chip({
  dotClass,
  label,
  tone,
  className,
}: {
  dotClass: string;
  label: string;
  tone: Tone;
  className: string;
}) {
  const toneClass =
    tone === "success"
      ? "text-green-600 bg-green-500/10"
      : tone === "warning"
      ? "text-yellow-600 bg-yellow-500/10"
      : "text-text-tertiary bg-neutral-200/60 dark:bg-neutral-100";

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${toneClass} ${className}`}
    >
      <span aria-hidden className={`inline-block h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}
