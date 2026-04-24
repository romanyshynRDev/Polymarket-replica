"use client";

import { useLivePricePolling } from "@/hooks/useLivePricePolling";

/**
 * Mount-once component that starts the polling loop for the open event.
 *
 * The page itself stays a server component — this small client island is
 * the only piece that needs browser APIs (visibility change, setTimeout).
 * Renders nothing; all updates flow through Jotai atoms consumed by the
 * chart and accordion.
 */
export function LivePriceSubscriber({ slug }: { slug: string }) {
  useLivePricePolling(slug);
  return null;
}
