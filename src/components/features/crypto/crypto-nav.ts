import type { CryptoSegment } from "@/lib/crypto/segments";

export type CryptoNavRow = {
  segment: CryptoSegment;
  label: string;
  href: string;
  /** Optional remote logo for asset rows */
  image?: string;
};

const T = (segment: CryptoSegment, label: string, path: string): CryptoNavRow => ({
  segment,
  label,
  href: path,
});

export const CRYPTO_TIMEFRAME_NAV: CryptoNavRow[] = [
  T("all", "All", "/crypto"),
  T("5M", "5 Min", "/crypto/5M"),
  T("15M", "15 Min", "/crypto/15M"),
  T("1H", "1 Hour", "/crypto/hourly"),
  T("4H", "4 Hours", "/crypto/4hour"),
  T("daily", "Daily", "/crypto/daily"),
  T("weekly", "Weekly", "/crypto/weekly"),
  T("monthly", "Monthly", "/crypto/monthly"),
  T("yearly", "Yearly", "/crypto/yearly"),
  T("pre-market", "Pre-Market", "/crypto/pre-market"),
  T("etf", "ETF", "/crypto/etf"),
];

export const CRYPTO_ASSET_NAV: CryptoNavRow[] = [
  {
    segment: "bitcoin",
    label: "Bitcoin",
    href: "/crypto/bitcoin",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/BTC+fullsize.png",
  },
  {
    segment: "ethereum",
    label: "Ethereum",
    href: "/crypto/ethereum",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/ETH+fullsize.jpg",
  },
  {
    segment: "solana",
    label: "Solana",
    href: "/crypto/solana",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/SOL-logo.png",
  },
  {
    segment: "xrp",
    label: "XRP",
    href: "/crypto/xrp",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/XRP-logo.png",
  },
  {
    segment: "dogecoin",
    label: "Dogecoin",
    href: "/crypto/dogecoin",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/dogecoin-9ae840dfa3.png",
  },
  {
    segment: "bnb",
    label: "BNB",
    href: "/crypto/bnb",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/bnb%20logo-247a9f7a39.png",
  },
  {
    segment: "microstrategy",
    label: "Microstrategy",
    href: "/crypto/microstrategy",
    image: "https://polymarket-upload.s3.us-east-2.amazonaws.com/will-microstrategy-purchase-bitcoin-july-1-7-mzoE5TYk_cCI.jpg",
  },
];
