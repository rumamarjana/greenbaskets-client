"use client"

import { useMemo, useState } from "react"

import {
  buildChartGeometry,
  formatAdminMoney,
  type RevenuePoint,
} from "@/lib/admin-data"
import type { AdminMonthlyPoint } from "@/lib/dashboard-api"

const CHART_WIDTH = 380
const CHART_HEIGHT = 190

type RevenueChartProps = {
  points: AdminMonthlyPoint[]
}

export function RevenueChart({ points }: RevenueChartProps) {
  const currency = points.find((point) => point.revenue.amount !== "0.00")
    ?.revenue.currency ?? points[0]?.revenue.currency ?? "BDT"
  const series: RevenuePoint[] = useMemo(
    () =>
      points.map((point) => ({
        label: point.label,
        value: Number(point.revenue.amount) || 0,
      })),
    [points],
  )
  const geometry = useMemo(
    () => buildChartGeometry(series, CHART_WIDTH, CHART_HEIGHT, 100),
    [series],
  )
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const hasRevenue = series.some((point) => point.value > 0)
  const peakIndex = series.reduce(
    (bestIndex, point, index) =>
      point.value > (series[bestIndex]?.value ?? -1) ? index : bestIndex,
    0,
  )
  const highlighted =
    geometry.points[activeIndex ?? peakIndex] ?? geometry.points[0]

  return (
    <section className="flex flex-col rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">
            Monthly Revenue
          </h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            Last 6 months &middot; {currency}
          </p>
        </div>
      </div>

      {!hasRevenue ? (
        <div className="flex min-h-[190px] items-center justify-center text-[12px] text-[#87978c]">
          No successful payments recorded yet.
        </div>
      ) : (
        <div className="relative w-full flex-1">
          <svg
            aria-label="Monthly revenue chart"
            className="h-auto w-full overflow-visible"
            role="img"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          >
            <defs>
              <linearGradient id="admin-revenue-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#7dd89a" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#7dd89a" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {geometry.ticks.map((tick) => (
              <g key={tick.label}>
                <text
                  className="fill-[#94a399] text-[9px]"
                  textAnchor="end"
                  x="34"
                  y={tick.y + 3}
                >
                  {tick.label}
                </text>
                <line
                  stroke="#edf2ed"
                  strokeWidth="1"
                  x1="42"
                  x2={CHART_WIDTH - 8}
                  y1={tick.y}
                  y2={tick.y}
                />
              </g>
            ))}

            <path d={geometry.areaPath} fill="url(#admin-revenue-fill)" />
            <path
              d={geometry.linePath}
              fill="none"
              stroke="#22a34e"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />

            {geometry.points.map((point, index) => (
              <g key={point.label}>
                <text
                  className="fill-[#87978c] text-[9px]"
                  textAnchor="middle"
                  x={point.x}
                  y={geometry.baselineY + 18}
                >
                  {point.label}
                </text>
                <circle
                  cx={point.x}
                  cy={point.y}
                  fill={
                    index === (activeIndex ?? peakIndex) ? "#14532d" : "#ffffff"
                  }
                  r="3.4"
                  stroke="#22a34e"
                  strokeWidth="2"
                />
                <circle
                  className="cursor-pointer outline-none"
                  cx={point.x}
                  cy={point.y}
                  fill="transparent"
                  onBlur={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  r="12"
                  role="button"
                  tabIndex={0}
                >
                  <title>
                    {`${point.label}: ${formatAdminMoney(
                      points[index]?.revenue.amount ?? "0.00",
                      currency,
                    )}`}
                  </title>
                </circle>
              </g>
            ))}
          </svg>

          {highlighted && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[165%] rounded-md bg-[#14532d] px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-white shadow-sm"
              style={{
                left: `${(highlighted.x / CHART_WIDTH) * 100}%`,
                top: `${(highlighted.y / CHART_HEIGHT) * 100}%`,
              }}
            >
              {formatAdminMoney(
                points[activeIndex ?? peakIndex]?.revenue.amount ?? "0.00",
                currency,
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
