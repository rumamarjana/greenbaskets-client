import {
  buildDonutSegments,
  ORDER_STATUS_SEGMENTS,
} from "@/lib/store-data"

const RADIUS = 52
const STROKE = 18

export function OrderStatus() {
  const arcs = buildDonutSegments(ORDER_STATUS_SEGMENTS, RADIUS)
  const total = ORDER_STATUS_SEGMENTS.reduce(
    (sum, segment) => sum + segment.value,
    0,
  )

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <h2 className="mb-4 text-[15px] font-bold text-[#1b3023]">Order Status</h2>
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div className="relative size-[140px] shrink-0">
          <svg
            aria-label="Order status distribution"
            className="size-full"
            role="img"
            viewBox="0 0 140 140"
          >
            <circle
              cx="70"
              cy="70"
              fill="none"
              r={RADIUS}
              stroke="#edf2ed"
              strokeWidth={STROKE}
            />
            {arcs.map((arc) => (
              <circle
                cx="70"
                cy="70"
                fill="none"
                key={arc.label}
                r={RADIUS}
                stroke={arc.color}
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeWidth={STROKE}
                transform="rotate(-90 70 70)"
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <strong className="text-[19px] font-bold text-[#1b3023]">
              {total}
            </strong>
            <span className="text-[10px] font-medium text-[#87978c]">Total</span>
          </div>
        </div>

        <ul className="min-w-[150px] space-y-2.5 text-[11px]">
          {ORDER_STATUS_SEGMENTS.map((segment) => (
            <li className="flex items-center gap-2" key={segment.label}>
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="text-[#55685c]">{segment.label}</span>
              <span className="ml-auto font-bold text-[#1b3023]">
                {segment.value}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
