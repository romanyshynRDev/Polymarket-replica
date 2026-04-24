"use client";

import { useId, useMemo } from "react";

export type LineSeries = {
  /** Unique key used for the React list and aria-labels. */
  id: string;
  /** Display name (shown in tooltips / legend). */
  label: string;
  /** Stroke / accent color. */
  color: string;
  /** Sorted ascending by `t`. `p` is a probability 0..1. */
  points: Array<{ t: number; p: number }>;
};

type Props = {
  series: LineSeries[];
  /** Width used for the SVG viewBox. */
  width?: number;
  /** Height used for the SVG viewBox. */
  height?: number;
  className?: string;
  /** How many X-axis ticks to render. */
  xTickCount?: number;
  /** Whether to render the area gradient under lines. Only when there is a single series. */
  showArea?: boolean;
  /**
   * When set, draws a pulsing dot at the last point of the matching series —
   * used to signal "live" price updates. Pass the series `id`; null/undefined
   * turns the marker off.
   */
  pulseSeriesId?: string | null;
  /**
   * Optional short string rendered as a floating pill next to the pulse
   * marker (e.g. the current `"48%"`). Only has an effect when
   * `pulseSeriesId` is set. The component positions the label automatically
   * so it stays inside the chart box.
   */
  pulseLabel?: string | null;
};

/**
 * Polymarket-style multi-line price chart.
 *
 * Pure presentational atom: takes normalized series + dimensions and draws
 * grid lines, a Y axis (0%/25%/50%/75%/100%), an X axis (date ticks) and one
 * path per series. All data mapping lives here; the feature layer owns
 * fetching, series selection and color assignment.
 *
 * The chart uses an internal margin so axis labels don't collide with the
 * plot, and `preserveAspectRatio="none"` is deliberately NOT used — we keep
 * aspect ratio fixed to avoid distorted text.
 */
export function LineChart({
  series,
  width = 890,
  height = 280,
  className,
  xTickCount = 6,
  showArea = false,
  pulseSeriesId = null,
  pulseLabel = null,
}: Props) {
  const titleId = useId();
  const gradientId = useId();

  const margin = { top: 12, right: 48, bottom: 24, left: 8 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const domain = useMemo(() => computeDomain(series), [series]);

  if (!series.length || !domain) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center text-[13px] text-text-tertiary"
      >
        No price history yet.
      </div>
    );
  }

  const xScale = (t: number) => ((t - domain.minT) / (domain.rangeT || 1)) * innerW;
  const yScale = (p: number) => innerH - Math.max(0, Math.min(1, p)) * innerH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xTicks = buildXTicks(domain.minT, domain.maxT, xTickCount);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>Price history</title>

      {/* Gradient for optional single-series area fill. */}
      <defs>
        {showArea && series[0] ? (
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series[0].color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={series[0].color} stopOpacity="0" />
          </linearGradient>
        ) : null}
      </defs>

      <g transform={`translate(${margin.left}, ${margin.top})`}>
        {/* Horizontal grid + Y-axis labels on the right */}
        {yTicks.map((t) => {
          const y = yScale(t);
          return (
            <g key={`y-${t}`}>
              <line
                x1={0}
                x2={innerW}
                y1={y}
                y2={y}
                stroke="var(--color-border)"
                strokeDasharray={t === 0 || t === 1 ? "0" : "2 4"}
                strokeWidth={1}
                shapeRendering="crispEdges"
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={innerW + 8}
                y={y}
                dy="0.32em"
                fontSize={11}
                fill="var(--color-text-tertiary)"
                fontFamily="inherit"
              >
                {Math.round(t * 100)}%
              </text>
            </g>
          );
        })}

        {/* X-axis labels along the bottom */}
        {xTicks.map((t, i) => {
          const x = xScale(t);
          const anchor = i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle";
          return (
            <text
              key={`x-${t}-${i}`}
              x={x}
              y={innerH + 16}
              fontSize={11}
              fill="var(--color-text-tertiary)"
              fontFamily="inherit"
              textAnchor={anchor}
            >
              {formatXTick(t, domain.rangeT)}
            </text>
          );
        })}

        {/* Area fill for the primary series (single-series events). */}
        {showArea && series[0] && series[0].points.length ? (
          <path
            d={buildAreaPath(series[0].points, xScale, yScale, innerW, innerH)}
            fill={`url(#${gradientId})`}
          />
        ) : null}

        {/* Series lines */}
        {series.map((s) => (
          <path
            key={s.id}
            d={buildLinePath(s.points, xScale, yScale)}
            fill="none"
            stroke={s.color}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* Live pulse marker + optional price label at the last point of
            the requested series. */}
        {pulseSeriesId
          ? (() => {
              const s = series.find((x) => x.id === pulseSeriesId);
              const last = s?.points.at(-1);
              if (!s || !last) return null;
              const cx = xScale(last.t);
              const cy = yScale(last.p);
              return (
                <>
                  <PulseMarker cx={cx} cy={cy} color={s.color} />
                  {pulseLabel ? (
                    <PulsePriceLabel
                      cx={cx}
                      cy={cy}
                      color={s.color}
                      text={pulseLabel}
                      innerW={innerW}
                      innerH={innerH}
                    />
                  ) : null}
                </>
              );
            })()
          : null}
      </g>
    </svg>
  );
}

/**
 * Solid dot + expanding fading ring. SVG `<animate>` is used instead of CSS
 * keyframes so the effect still renders correctly when the chart is drawn
 * into contexts without a CSS layer (tests, exports).
 */
function PulseMarker({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g aria-hidden>
      <circle cx={cx} cy={cy} r={6} fill={color} fillOpacity={0.25}>
        <animate
          attributeName="r"
          values="4;14"
          dur="1.4s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="fill-opacity"
          values="0.45;0"
          dur="1.4s"
          repeatCount="indefinite"
        />
      </circle>
      <circle cx={cx} cy={cy} r={3.5} fill={color} stroke="var(--color-neutral-0)" strokeWidth={1.5} />
    </g>
  );
}

/**
 * Floating pill that follows the pulse marker and shows the current price.
 *
 * Rendered as pure SVG (no foreignObject) so it scales cleanly with the
 * chart's viewBox and appears correctly during SSR. The pill is positioned
 * 18px above the marker by default and auto-flips to the left/right/below
 * so it never clips against the inner plot rectangle.
 */
function PulsePriceLabel({
  cx,
  cy,
  color,
  text,
  innerW,
  innerH,
}: {
  cx: number;
  cy: number;
  color: string;
  text: string;
  innerW: number;
  innerH: number;
}) {
  // Text metrics are approximated — SVG doesn't give us a cheap way to
  // measure during render. 7.2px/char is a safe upper bound for an 11px
  // tabular font at the weights we use here.
  const charWidth = 7.2;
  const padX = 8;
  const padY = 4;
  const textLen = text.length * charWidth;
  const pillW = textLen + padX * 2;
  const pillH = 20;

  // Preferred: centered above the marker. Fall back to right/left/below so
  // the pill stays inside the plot box for markers near the edge.
  let x = cx - pillW / 2;
  let y = cy - pillH - 10;

  if (y < 0) {
    // Not enough room above — place to the right of the marker.
    x = cx + 10;
    y = cy - pillH / 2;
    if (x + pillW > innerW) {
      // Then try to the left.
      x = cx - pillW - 10;
    }
    if (x < 0) {
      // Last resort: below the marker, inside the plot.
      x = Math.max(0, Math.min(innerW - pillW, cx - pillW / 2));
      y = Math.min(innerH - pillH, cy + 10);
    }
  } else {
    // Keep horizontally inside the plot when the marker is near either edge.
    if (x < 0) x = 0;
    if (x + pillW > innerW) x = innerW - pillW;
  }

  const textX = x + pillW / 2;
  const textY = y + pillH / 2;

  return (
    <g aria-hidden pointerEvents="none">
      <rect
        x={x}
        y={y}
        width={pillW}
        height={pillH}
        rx={pillH / 2}
        ry={pillH / 2}
        fill={color}
      />
      <text
        x={textX}
        y={textY}
        dy="0.35em"
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fontFamily="inherit"
        fill="#fff"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {text}
      </text>
    </g>
  );
}

/* ---------------------------- helpers ---------------------------- */

type Domain = { minT: number; maxT: number; rangeT: number };

function computeDomain(series: LineSeries[]): Domain | null {
  let minT = Number.POSITIVE_INFINITY;
  let maxT = Number.NEGATIVE_INFINITY;

  for (const s of series) {
    for (const { t } of s.points) {
      if (t < minT) minT = t;
      if (t > maxT) maxT = t;
    }
  }

  if (!Number.isFinite(minT) || !Number.isFinite(maxT)) return null;
  return { minT, maxT, rangeT: maxT - minT || 1 };
}

function buildLinePath(
  points: LineSeries["points"],
  x: (t: number) => number,
  y: (p: number) => number
) {
  if (points.length === 0) return "";
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${x(pt.t).toFixed(2)} ${y(pt.p).toFixed(2)}`)
    .join(" ");
}

function buildAreaPath(
  points: LineSeries["points"],
  x: (t: number) => number,
  y: (p: number) => number,
  _w: number,
  h: number
) {
  const line = buildLinePath(points, x, y);
  if (!line) return "";
  // Close the path along the bottom edge to form an area.
  const last = points[points.length - 1];
  const first = points[0];
  return `${line} L ${x(last.t).toFixed(2)} ${h.toFixed(2)} L ${x(first.t).toFixed(2)} ${h.toFixed(2)} Z`;
}

/**
 * Pick `count` evenly-spaced timestamps in `[minT, maxT]`. We round to the
 * nearest data boundary later when labeling, so the exact timestamps just
 * need to produce a sensible spread.
 */
function buildXTicks(minT: number, maxT: number, count: number): number[] {
  if (count <= 1) return [minT];
  const step = (maxT - minT) / (count - 1);
  return Array.from({ length: count }, (_, i) => minT + step * i);
}

/**
 * Format an axis tick. For short intervals (<=48h) we show time-of-day;
 * for longer ranges we show month + day. This mirrors how Polymarket's
 * own chart adapts labels to the selected time window.
 */
function formatXTick(t: number, rangeT: number): string {
  const d = new Date(t * 1000);
  if (Number.isNaN(d.getTime())) return "";

  const twoDays = 48 * 60 * 60;
  if (rangeT <= twoDays) {
    return d.toLocaleTimeString("en-US", { hour: "numeric", hour12: true });
  }

  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
