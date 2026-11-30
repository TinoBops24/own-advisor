"use client";

// Year-by-year: what you'd have if you bought vs if you rented

import { useState } from "react";
import { randFormat } from "@/lib/format";

// Validated for colour-blind separation; renting is also dashed so colour isn't the only cue
const BUY = "#1A8F6A";
const RENT = "#C2661B";

const W = 640;
const H = 300;
const L = 58;
const R = 76;
const T = 20;
const B = 34;

function short(value: number): string {
  const abs = Math.abs(value);
  const text = abs >= 1e6 ? `R${Number((abs / 1e6).toFixed(1))}M` : abs >= 1e3 ? `R${Math.round(abs / 1e3)}k` : `R${abs}`;
  return value < 0 ? `−${text}` : text;
}

export default function BreakEvenChart({
  buy,
  rent,
  plan,
  breakEven,
}: {
  buy: number[];
  rent: number[];
  plan: number;
  breakEven: number | null;
}) {
  const [year, setYear] = useState<number | null>(null);
  const years = Math.min(buy.length - 1, Math.max(20, (breakEven ?? 0) + 3, Math.ceil(plan) + 3));
  const shown = [...buy.slice(0, years + 1), ...rent.slice(0, years + 1)];
  const step = Math.max(...shown) > 4e6 ? 1e6 : 5e5;
  const top = Math.ceil(Math.max(...shown, 1) / step) * step;
  const bottom = Math.min(0, Math.floor(Math.min(...shown) / step) * step);
  const x = (y: number) => L + (y / years) * (W - L - R);
  const yv = (v: number) => T + (1 - (v - bottom) / (top - bottom)) * (H - T - B);
  const points = (series: number[]) =>
    series.slice(0, years + 1).map((v, i) => `${x(i).toFixed(1)},${yv(v).toFixed(1)}`).join(" ");

  const gridValues: number[] = [];
  for (let v = bottom; v <= top; v += step) gridValues.push(v);

  // Keep the two end labels from overlapping
  let buyLabel = yv(buy[years]);
  let rentLabel = yv(rent[years]);
  if (Math.abs(buyLabel - rentLabel) < 14) {
    const nudge = (14 - Math.abs(buyLabel - rentLabel)) / 2;
    if (buyLabel < rentLabel) { buyLabel -= nudge; rentLabel += nudge; } else { buyLabel += nudge; rentLabel -= nudge; }
  }

  // Where the lines cross, between the year before break-even and break-even
  let cross: { cx: number; cy: number } | null = null;
  if (breakEven !== null && breakEven > 0 && breakEven <= years) {
    const d0 = buy[breakEven - 1] - rent[breakEven - 1];
    const d1 = buy[breakEven] - rent[breakEven];
    const t = breakEven - 1 + -d0 / (d1 - d0);
    const v = rent[breakEven - 1] + (t - (breakEven - 1)) * (rent[breakEven] - rent[breakEven - 1]);
    cross = { cx: x(t), cy: yv(v) };
  }

  const planX = x(Math.min(plan, years));
  const hoverX = year === null ? null : x(year);

  function pick(clientX: number, rect: DOMRect) {
    const vx = ((clientX - rect.left) / rect.width) * W;
    const y = Math.round(((vx - L) / (W - L - R)) * years);
    setYear(y >= 0 && y <= years ? y : null);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-5 text-sm text-on-surface-variant">
        <span className="inline-flex items-center gap-2">
          <svg width="22" height="8" aria-hidden="true"><line x1="1" y1="4" x2="21" y2="4" stroke={BUY} strokeWidth="3" strokeLinecap="round" /></svg>
          If you buy
        </span>
        <span className="inline-flex items-center gap-2">
          <svg width="22" height="8" aria-hidden="true"><line x1="1" y1="4" x2="21" y2="4" stroke={RENT} strokeWidth="3" strokeLinecap="round" strokeDasharray="6 4" /></svg>
          If you rent
        </span>
      </div>
      <div className="relative mt-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full touch-pan-y focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          role="img"
          tabIndex={0}
          aria-label={`Chart of what you'd have over ${years} years. ${
            breakEven === null ? "Buying does not pull ahead within 30 years" : `Buying pulls ahead in year ${breakEven}`
          }. Your plan is ${plan} years. Use the left and right arrow keys to read each year.`}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setYear(null)}
          onBlur={() => setYear(null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            const start = year ?? Math.min(Math.round(plan), years);
            setYear(Math.max(0, Math.min(years, start + (e.key === "ArrowRight" ? 1 : -1))));
          }}
        >
          {gridValues.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={yv(v)} y2={yv(v)} stroke={v === 0 ? "#C5CEC9" : "#E6ECE9"} />
              <text x={L - 8} y={yv(v) + 4} textAnchor="end" fontSize="11" fill="#5B6660">{short(v)}</text>
            </g>
          ))}
          {Array.from({ length: Math.floor(years / 5) + 1 }, (_, i) => i * 5).map((y) => (
            <text key={y} x={x(y)} y={H - 14} textAnchor="middle" fontSize="11" fill="#5B6660">{y}</text>
          ))}
          <text x={W - R} y={H - 1} textAnchor="end" fontSize="11" fill="#5B6660">years from now</text>

          <line x1={planX} x2={planX} y1={T} y2={H - B} stroke="#5B6660" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x={planX + 6} y={T + 12} fontSize="12" fontWeight="700" fill="#101413">You plan to stay {plan} years</text>

          <polyline points={points(rent)} fill="none" stroke={RENT} strokeWidth="2.5" strokeDasharray="7 5" strokeLinejoin="round" />
          <polyline points={points(buy)} fill="none" stroke={BUY} strokeWidth="2.5" strokeLinejoin="round" />
          {cross && (
            <g>
              <circle cx={cross.cx} cy={cross.cy} r="5.5" fill="#fff" stroke="#101413" strokeWidth="2" />
              <text
                x={cross.cx - L > 190 ? cross.cx - 8 : cross.cx + 10}
                y={cross.cy - 12}
                textAnchor={cross.cx - L > 190 ? "end" : "start"}
                fontSize="12"
                fontWeight="700"
                fill="#101413"
                stroke="#fff"
                strokeWidth="4"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                Buying pulls ahead, year {breakEven}
              </text>
            </g>
          )}
          <text x={W - R + 8} y={buyLabel + 4} fontSize="12" fontWeight="700" fill="#101413">Buy</text>
          <text x={W - R + 8} y={rentLabel + 4} fontSize="12" fontWeight="700" fill="#101413">Rent</text>

          {hoverX !== null && year !== null && (
            <g>
              <line x1={hoverX} x2={hoverX} y1={T} y2={H - B} stroke="#5B6660" strokeWidth="1" />
              <circle cx={hoverX} cy={yv(buy[year])} r="4" fill={BUY} stroke="#fff" strokeWidth="2" />
              <circle cx={hoverX} cy={yv(rent[year])} r="4" fill={RENT} stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>
        {year !== null && hoverX !== null && (
          <div
            className="pointer-events-none absolute top-6 rounded-md border border-outline-variant bg-surface px-3 py-2 text-xs shadow-card"
            style={{ left: `${(hoverX / W) * 100}%`, transform: hoverX > W / 2 ? "translateX(calc(-100% - 10px))" : "translateX(10px)" }}
          >
            <p className="font-semibold text-on-surface">Year {year}</p>
            <p className="tabular-nums text-on-surface">If you buy: {randFormat(buy[year])}</p>
            <p className="tabular-nums text-on-surface">If you rent: {randFormat(rent[year])}</p>
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-on-primary-container">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-left text-on-surface-variant">
                <th className="py-1 pr-4 font-medium">Year</th>
                <th className="py-1 pr-4 text-right font-medium">If you buy</th>
                <th className="py-1 text-right font-medium">If you rent</th>
              </tr>
            </thead>
            <tbody>
              {buy.slice(0, years + 1).map((v, i) => (
                <tr key={i} className="border-t border-outline-variant/60">
                  <td className="py-1 pr-4">{i}</td>
                  <td className="py-1 pr-4 text-right">{randFormat(v)}</td>
                  <td className="py-1 text-right">{randFormat(rent[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
