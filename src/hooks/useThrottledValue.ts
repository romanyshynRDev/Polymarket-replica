"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Return a throttled copy of `value` that updates at most once per
 * `intervalMs`.
 *
 * Semantics (leading + trailing edge):
 *   - The very first render mirrors `value` immediately — no visible lag on
 *     mount.
 *   - Subsequent changes within the throttle window are coalesced: we drop
 *     intermediate values and emit the *latest* one when the window ends.
 *   - When updates stop, the most recently emitted value stays put (no
 *     stale trailing emission without a new input).
 *
 * Designed for stabilising fast-moving readouts (live-price headline,
 * change-% badge, pulse label) without lagging the underlying data source:
 * the atom can still be ticked at WS cadence while this hook gates what
 * the human actually reads.
 */
export function useThrottledValue<T>(value: T, intervalMs: number = 500): T {
  const [throttled, setThrottled] = useState<T>(value);
  const lastEmittedAtRef = useRef<number>(0);
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastEmittedAtRef.current;

    if (elapsed >= intervalMs) {
      // Window has passed — leading-edge emit and restart the timer.
      lastEmittedAtRef.current = now;
      setThrottled(value);
      return;
    }

    // Still within the current window — replace any pending trailing emit
    // with a fresh one keyed on the latest value. When the timer fires we
    // flush that value and close out the window.
    if (pendingTimerRef.current !== null) {
      clearTimeout(pendingTimerRef.current);
    }
    pendingTimerRef.current = setTimeout(() => {
      lastEmittedAtRef.current = Date.now();
      setThrottled(value);
      pendingTimerRef.current = null;
    }, intervalMs - elapsed);

    return () => {
      if (pendingTimerRef.current !== null) {
        clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
    };
  }, [value, intervalMs]);

  return throttled;
}
