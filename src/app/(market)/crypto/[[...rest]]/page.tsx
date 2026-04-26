import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CryptoPageClient } from "@/components/features/crypto/CryptoPageClient";
import { getEvents } from "@/lib/api/polymarket";
import { isKnownCryptoPathSegment, parseCryptoPathSegment } from "@/lib/crypto/segments";

export const revalidate = 30;

const CRYPTO_EVENTS_LIMIT = 220;

function isLikelyDnsOrNetworkFailure(e: unknown): boolean {
  if (!(e instanceof Error)) return false;
  if (/ENOTFOUND|getaddrinfo|fetch failed/i.test(e.message)) return true;
  const c = e.cause;
  if (c instanceof Error && /ENOTFOUND|getaddrinfo/i.test(c.message)) return true;
  if (c && typeof c === "object" && "code" in c && (c as { code?: string }).code === "ENOTFOUND") return true;
  return false;
}

type Props = {
  params: Promise<{ rest?: string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { rest } = await params;
  const seg = parseCryptoPathSegment(rest?.[0]);
  const suffix = seg === "all" ? "" : ` — ${seg}`;
  return {
    title: `Crypto${suffix} | Polymarket`,
    description: "Browse live crypto prediction markets, odds, and volume.",
  };
}

export default async function CryptoCategoryPage({ params }: Props) {
  const { rest } = await params;
  if (rest && rest.length > 1) {
    redirect(`/crypto/${rest[0]}`);
  }
  const first = rest?.[0];
  if (first && !isKnownCryptoPathSegment(first)) {
    redirect("/crypto");
  }
  const segment = parseCryptoPathSegment(first);

  let allEvents: Awaited<ReturnType<typeof getEvents>> = [];
  let loadError: string | null = null;

  try {
    allEvents = await getEvents({
      closed: false,
      active: true,
      tag_slug: "crypto",
      limit: CRYPTO_EVENTS_LIMIT,
      order: "volume24hr",
      ascending: false,
    });
  } catch (e) {
    const dns = isLikelyDnsOrNetworkFailure(e);
    loadError = dns
      ? "Не вдалося з’єднатися з Polymarket API (DNS/мережа). Перевірте інтернет, VPN або DNS і оновіть сторінку."
      : "Не вдалося завантажити ринки. Спробуйте оновити сторінку пізніше.";
  }

  return (
    <main
      id="__pm_main"
      tabIndex={-1}
      className="min-h-[calc(100dvh-var(--navbar-height,5rem))] w-full scroll-mt-(--navbar-height,5rem) bg-background"
    >
      <CryptoPageClient allEvents={allEvents} activeSegment={segment} loadError={loadError} />
    </main>
  );
}
