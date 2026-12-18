"use client";

import { useEffect, useRef, useState } from "react";

export type MonthPoint = { label: string; values: number[] };

// Validated with the dataviz palette checker (light surface): all checks pass.
const SERIES_COLORS = ["#2a78d6", "#eb6834"];

const money = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(n);
const short = (n: number) =>
  n >= 1_000_000 ? `R${(n / 1_000_000).toFixed(1)}m` : n >= 1000 ? `R${Math.round(n / 1000)}k` : `R${Math.round(n)}`;

function niceMax(v: number) {
  if (v <= 0) return 1000;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Bar path with a 4px rounded top and a square base. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, h, w / 2);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

/** Grouped monthly bars (one shared Rand axis), with hover/focus tooltip, legend and a table view. */
export function MoneyBarChart({ data, series }: { data: MonthPoint[]; series: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  // On phones the chart scrolls sideways: start at the latest months
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [showTable]);

  const W = 720;
  const H = 260;
  const pad = { top: 12, right: 8, bottom: 28, left: 52 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = niceMax(Math.max(0, ...data.flatMap((d) => d.values)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const band = innerW / Math.max(data.length, 1);
  const barW = Math.min(24, (band * 0.7 - 2 * (series.length - 1)) / series.length);
  const groupW = barW * series.length + 2 * (series.length - 1);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;

  const point = active !== null ? data[active] : null;
  const tipLeft = active !== null ? ((pad.left + band * active + band / 2) / W) * 100 : 0;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-neutral-600">
        {series.map((s, i) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SERIES_COLORS[i] }} aria-hidden />
            {s}
          </span>
        ))}
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="ml-auto text-neutral-500 underline hover:text-neutral-800"
        >
          {showTable ? "Show chart" : "Show as table"}
        </button>
      </div>

      {showTable ? (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-neutral-500">
            <tr>
              <th className="py-1 font-medium">Month</th>
              {series.map((s) => (
                <th key={s} className="py-1 text-right font-medium">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.map((d) => (
              <tr key={d.label}>
                <td className="py-1">{d.label}</td>
                {d.values.map((v, i) => (
                  <td key={i} className="py-1 text-right tabular-nums">
                    {money(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div ref={scroller} className="overflow-x-auto">
        <div className="relative min-w-[640px] md:min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${series.join(" and ")} by month`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="#e7e5e4" strokeWidth={1} />
                <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#78716c">
                  {short(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const gx = pad.left + band * i + (band - groupW) / 2;
              return (
                <g key={d.label}>
                  {/* Whole band is the hit target, bigger than the bars */}
                  <rect
                    x={pad.left + band * i}
                    y={pad.top}
                    width={band}
                    height={innerH}
                    fill={active === i ? "#f5f5f4" : "transparent"}
                    tabIndex={0}
                    aria-label={`${d.label}: ${series.map((s, k) => `${s} ${money(d.values[k])}`).join(", ")}`}
                    onPointerEnter={() => setActive(i)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="outline-none"
                  />
                  {d.values.map((v, k) =>
                    v > 0 ? (
                      <path
                        key={k}
                        d={barPath(gx + k * (barW + 2), y(v), barW, y(0) - y(v))}
                        fill={SERIES_COLORS[k]}
                        opacity={active === null || active === i ? 1 : 0.55}
                        pointerEvents="none"
                      />
                    ) : null
                  )}
                  <text x={pad.left + band * i + band / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#78716c">
                    {d.label}
                  </text>
                </g>
              );
            })}
            <line x1={pad.left} x2={W - pad.right} y1={y(0)} y2={y(0)} stroke="#a8a29e" strokeWidth={1} />
          </svg>

          {point && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-md"
              style={{ left: `${Math.min(Math.max(tipLeft, 12), 88)}%` }}
              role="status"
            >
              <p className="mb-1 text-neutral-500">{point.label}</p>
              {series.map((s, k) => (
                <p key={s} className="flex items-center gap-2">
                  <span className="inline-block h-0.5 w-3" style={{ background: SERIES_COLORS[k] }} aria-hidden />
                  <span className="font-semibold tabular-nums text-neutral-900">{money(point.values[k])}</span>
                  <span className="text-neutral-500">{s}</span>
                </p>
              ))}
            </div>
          )}
        </div>
        </div>
      )}
    </div>
  );
}
