"use client";

type ProbabilityArcProps = {
  probability: number;
  color: string;
  label: string;
};

/**
 * Round to a fixed precision so the string we feed into SVG attributes is
 * identical between Node.js (SSR) and the browser at hydration time.
 * `Math.sin` / `Math.cos` are not bit-exact across engines, which causes
 * React hydration mismatches on paths otherwise.
 */
function r4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function toSvg(r: number, mathDeg: number) {
  const a = (mathDeg * Math.PI) / 180;
  return { x: r4(r * Math.cos(a)), y: r4(-r * Math.sin(a)) };
}

function svgArc(r: number, fromDeg: number, toDeg: number) {
  const from = toSvg(r, fromDeg);
  const to = toSvg(r, toDeg);
  let span = fromDeg - toDeg;
  if (span < 0) span += 360;
  const largeArc = span > 180 ? 1 : 0;
  return `M ${from.x} ${from.y} A ${r} ${r} 0 ${largeArc} 1 ${to.x} ${to.y}`;
}

export function ProbabilityArc({ probability, color, label }: ProbabilityArcProps) {
  const pct = Math.max(0, Math.min(1, probability));
  const r = 29;
  const sw = 4.5;

  const ARC_START = 190;
  const ARC_END = 350;
  const ARC_SPAN = 200;

  const viewBoxH = r4(r + r * Math.sin((10 * Math.PI) / 180));

  const isTiny = pct > 0 && pct < 0.01;
  const percentText = isTiny ? "<1%" : `${Math.round(pct * 100)}%`;

  const progressEndDeg = ARC_START - pct * ARC_SPAN;

  return (
    <div className="flex w-[58px] flex-col items-end justify-center gap-2 ml-2 mr-1">
      <div className="flex">
        <svg
          width="58"
          height={viewBoxH}
          viewBox={`-29 -29 58 ${viewBoxH}`}
          style={{ width: 58, maxWidth: 58, overflow: "visible" }}
        >
          {pct < 0.995 && (
            <path
              className="stroke-neutral-100 dark:stroke-neutral-200"
              d={svgArc(r, progressEndDeg, ARC_END)}
              fill="none"
              strokeWidth={sw}
              strokeLinecap="round"
            />
          )}

          {isTiny ? (
            (() => {
              const p = toSvg(r, ARC_START);
              return <circle cx={p.x} cy={p.y} r="2.6" fill={color} fillOpacity={0.9} />;
            })()
          ) : pct > 0.005 ? (
            <path
              d={svgArc(r, ARC_START, progressEndDeg)}
              fill="none"
              stroke={color}
              strokeOpacity={0.4 + pct * 0.6}
              strokeWidth={sw}
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      </div>
      <div className="flex flex-col items-center w-full -translate-y-[28px]">
        <p className="font-medium text-[18px] text-center">{percentText}</p>
        <p className="font-semibold text-text-secondary text-[11px] text-center line-clamp-2">{label}</p>
      </div>
    </div>
  );
}

