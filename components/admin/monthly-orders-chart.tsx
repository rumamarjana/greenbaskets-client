"use client"

import { useMemo, useState } from "react"

import type { AdminMonthlyPoint } from "@/lib/dashboard-api"

const CHART_WIDTH = 380
const CHART_HEIGHT = 190
const PADDING = { top: 16, right: 10, bottom: 26, left: 36 }

type MonthlyOrdersChartProps = {
  points: AdminMonthlyPoint[]
}

export function MonthlyOrdersChart({ points }: MonthlyOrdersChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const maxOrders = useMemo(
    () => Math.max(1, ...points.map((point) => point.orders)),
    [points],
  )
  const plotWidth = CHART_WIDTH - PADDING.left - PADDING.right
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom
  const baselineY = PADDING.top + plotHeight
  const hasOrders = points.some((point) => point.orders > 0)

  const bars = points.map((point, index) => {
    const slot = plotWidth / Math.max(1, points.length)
    const barWidth = Math.min(36, slot * 0.55)
    const x = PADDING.left + slot * index + (slot - barWidth) / 2
    const height = (point.orders / maxOrders) * plotHeight
    return { ...point, x, width: barWidth, height, y: baselineY - height }
  })

  return (
    <section className="flex flex-col rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">
            Monthly Orders
          </h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            Last 6 months &middot; order volume
          </p>
        </div>
      </div>

      {!hasOrders ? (
        <div className="flex min-h-[190px] items-center justify-center text-[12px] text-[#87978c]">
          No orders placed yet.
        </div>
      ) : (
        <div className="relative w-full flex-1">
          <svg
            aria-label="Monthly orders chart"
            className="h-auto w-full overflow-visible"
            role="img"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = baselineY - plotHeight * ratio
              return (
                <g key={ratio}>
                  <text
                    className="fill-[#94a399] text-[9px]"
                    textAnchor="end"
                    x="30"
                    y={y + 3}
                  >
                    {Math.round(maxOrders * ratio)}
                  </text>
                  <line
                    stroke="#edf2ed"
                    strokeWidth="1"
                    x1={PADDING.left}
                    x2={CHART_WIDTH - PADDING.right}
                    y1={y}
                    y2={y}
                  />
                </g>
              )
            })}

            {bars.map((bar, index) => (
              <g key={bar.month}>
                <rect
                  className="cursor-pointer outline-none"
                  fill={
                    index === activeIndex ? "#14532d" : "#22a34e"
                  }
                  height={Math.max(0, bar.height)}
                  onBlur={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  role="button"
                  rx="4"
                  tabIndex={0}
                  width={bar.width}
                  x={bar.x}
                  y={bar.y}
                >
                  <title>{`${bar.label}: ${bar.orders} orders`}</title>
                </rect>
                <text
                  className="fill-[#87978c] text-[9px]"
                  textAnchor="middle"
                  x={bar.x + bar.width / 2}
                  y={baselineY + 18}
                >
                  {bar.label}
                </text>
              </g>
            ))}
          </svg>

          {activeIndex !== null && bars[activeIndex] && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[120%] rounded-md bg-[#14532d] px-2.5 py-1 text-[10px] font-bold whitespace-nowrap text-white shadow-sm"
              style={{
                left: `${((bars[activeIndex].x + bars[activeIndex].width / 2) / CHART_WIDTH) * 100}%`,
                top: `${(bars[activeIndex].y / CHART_HEIGHT) * 100}%`,
              }}
            >
              {bars[activeIndex].label}: {bars[activeIndex].orders} orders
            </div>
          )}
        </div>
      )}
    </section>
  )
}
