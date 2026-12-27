"use client"

import type { AdminOrderStatusCount } from "@/lib/dashboard-api"
import { cn } from "@/lib/utils"

const STATUS_TONES = [
  "bg-[#22a34e]",
  "bg-[#f59e0b]",
  "bg-[#2563eb]",
  "bg-[#7c3aed]",
  "bg-[#0d9488]",
  "bg-[#dc2626]",
]

type OrderStatusProps = {
  items: AdminOrderStatusCount[]
  totalOrders: number
}

export function OrderStatus({ items, totalOrders }: OrderStatusProps) {
  const total = items.reduce((sum, item) => sum + item.count, 0) || totalOrders

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">Order Status</h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            Breakdown of all orders
          </p>
        </div>
        <span className="rounded-md bg-[#eef8f0] px-2 py-1 text-[10px] font-bold text-[#15803d]">
          {total.toLocaleString("en-US")} total
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex min-h-[160px] items-center justify-center text-[12px] text-[#87978c]">
          No order status data yet.
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((item, index) => {
            const percent = total > 0 ? Math.round((item.count / total) * 100) : 0
            return (
              <div key={item.status}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#33473b]">
                    {item.status}
                  </span>
                  <span className="font-semibold text-[#5f7266]">
                    {item.count.toLocaleString("en-US")} ({percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#edf2ed]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      STATUS_TONES[index % STATUS_TONES.length],
                    )}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
