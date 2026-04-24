import { NextResponse } from "next/server";
import { getEvents } from "@/lib/api/polymarket";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tag_slug = url.searchParams.get("tag_slug") ?? undefined;

  const events = await getEvents({
    closed: false,
    active: true,
    limit: 36,
    order: "volume24hr",
    ascending: false,
    tag_slug,
  });

  return NextResponse.json(events, {
    headers: {
      // Allow Next to cache/revalidate the response a bit
      "Cache-Control": "s-maxage=30, stale-while-revalidate=300",
    },
  });
}

