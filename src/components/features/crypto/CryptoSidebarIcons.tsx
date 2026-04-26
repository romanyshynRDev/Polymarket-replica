"use client";

import type { ReactNode } from "react";

import type { CryptoSegment } from "@/lib/crypto/segments";

const vb = "0 0 20 20";
const stroke = "currentColor";
const sw = 1.35;

/** Polymarket-style sidebar icons (timeframe column). */
export function cryptoTimeframeIcon(segment: CryptoSegment): ReactNode {
  switch (segment) {
    case "all":
      return <IconGridFour />;
    case "5M":
      return <IconBarsThree />;
    case "15M":
      return <IconClockQuarter />;
    case "1H":
      return <IconClockRotate />;
    case "4H":
      return <IconClockSimple />;
    case "daily":
    case "yearly":
      return <IconCalendarDots />;
    case "weekly":
      return <IconBarsChart />;
    case "monthly":
      return <IconLineTrend />;
    case "pre-market":
      return <IconChartSquare />;
    case "etf":
      return <IconChartSquareUp />;
    default:
      return <IconClockSimple />;
  }
}

function IconGridFour() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <rect x="2.75" y="2.75" width="5.75" height="5.75" rx="1" fill="none" stroke={stroke} strokeWidth={sw} />
      <rect x="11.5" y="2.75" width="5.75" height="5.75" rx="1" fill="none" stroke={stroke} strokeWidth={sw} />
      <rect x="2.75" y="11.5" width="5.75" height="5.75" rx="1" fill="none" stroke={stroke} strokeWidth={sw} />
      <rect x="11.5" y="11.5" width="5.75" height="5.75" rx="1" fill="none" stroke={stroke} strokeWidth={sw} />
    </svg>
  );
}

/** “5 Min” — three lines of decreasing length (activity / short window). */
function IconBarsThree() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <path d="M3.5 6h13" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <path d="M3.5 10h9" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <path d="M3.5 14h5.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

/** “15 Min” — faint full ring + bold first-quarter arc (12→3). */
function IconClockQuarter() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <circle cx="10" cy="10" r="6.75" fill="none" stroke={stroke} strokeWidth={sw} opacity="0.35" />
      <path
        d="M10 3.25a6.75 6.75 0 0 1 6.75 6.75"
        fill="none"
        stroke={stroke}
        strokeWidth={sw * 1.45}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** “1 Hour” — circular motion / sweep. */
function IconClockRotate() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <path
        d="M10 3.5a6.5 6.5 0 1 1-6.35 5.15"
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
      />
      <path d="M5.2 7.2 3.4 5.9 4.7 4.1" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="1.1" fill={stroke} />
    </svg>
  );
}

/** “4 Hours” — classic two-hand clock. */
function IconClockSimple() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <circle cx="10" cy="10" r="6.75" fill="none" stroke={stroke} strokeWidth={sw} />
      <path d="M10 10V6.25" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <path d="M10 10h3.25" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <circle cx="10" cy="10" r="0.9" fill={stroke} />
    </svg>
  );
}

/** Daily / Yearly — calendar with dot grid. */
function IconCalendarDots() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <rect x="3.75" y="4.5" width="12.5" height="12" rx="1.25" fill="none" stroke={stroke} strokeWidth={sw} />
      <path d="M3.75 7.75h12.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <circle cx="7.25" cy="11.25" r="0.85" fill={stroke} />
      <circle cx="10" cy="11.25" r="0.85" fill={stroke} />
      <circle cx="12.75" cy="11.25" r="0.85" fill={stroke} />
      <circle cx="7.25" cy="14" r="0.85" fill={stroke} />
      <circle cx="10" cy="14" r="0.85" fill={stroke} />
      <circle cx="12.75" cy="14" r="0.85" fill={stroke} />
    </svg>
  );
}

/** Weekly — three ascending bars. */
function IconBarsChart() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <path d="M4.5 14.5V10" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <path d="M10 14.5V7" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      <path d="M15.5 14.5V4.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

/** Monthly — jagged line trending up. */
function IconLineTrend() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <path
        d="M3.5 13.5 6.5 10l2.5 2.5 3-4 2.5 2 4.5-5.5"
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Pre-market — chart in a square frame. */
function IconChartSquare() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <rect x="3.5" y="3.5" width="13" height="13" rx="1.25" fill="none" stroke={stroke} strokeWidth={sw} />
      <path
        d="M5.5 13.5 8 10.5l2.5 2 4-5.5 3 3.5"
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** ETF — chart in square with clearer uptick at end. */
function IconChartSquareUp() {
  return (
    <svg viewBox={vb} width="20" height="20" aria-hidden className="shrink-0">
      <rect x="3.5" y="3.5" width="13" height="13" rx="1.25" fill="none" stroke={stroke} strokeWidth={sw} />
      <path
        d="M5.5 12.5 8.5 9.5l2.5 2 2.5-3.5L16 5.5"
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
