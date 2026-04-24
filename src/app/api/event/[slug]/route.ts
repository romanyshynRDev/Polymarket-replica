import { NextResponse } from "next/server";
import { getEventBySlug } from "@/lib/api/polymarket";

export const runtime = "nodejs";
// Opt out of any implicit page-level data cache — the whole point of this
// route is to be hit on a polling loop from the browser.
export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = {
  params: Promise<{ slug: string }>;
};

/**
 * Browser-friendly proxy for a single Gamma event.
 *
 * Gamma's public API doesn't send `Access-Control-Allow-Origin`, so the
 * client-side polling loop can't hit it directly from localhost. This
 * thin route re-exposes it from our own origin (no CORS issues) and uses
 * `no-store` so each poll gets truly fresh outcome prices.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  const { slug } = await params;

  const event = await getEventBySlug(slug, { cache: "no-store" });

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json(event, {
    headers: {
      // Never let intermediate caches hold this — polling wants fresh values
      // every tick, and the Gamma hit itself is already fast.
      "Cache-Control": "no-store",
    },
  });
}
