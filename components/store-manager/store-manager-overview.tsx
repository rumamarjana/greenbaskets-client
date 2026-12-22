import { StatCard } from "@/components/admin/stat-card"
import { STORE_STATS } from "@/lib/store-data"

import { OrderStatus } from "./order-status"
import { StoreProducts } from "./store-products"

export function StoreManagerOverview() {
  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          Store Manager Dashboard
        </h1>
        <p className="mt-1 text-[12px] text-[#7a8b80]">
          Manage your store and orders
        </p>
      </div>

      <section
        aria-label="Store metrics"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {STORE_STATS.map((stat) => (
          <StatCard
            icon={stat.icon}
            key={stat.id}
            label={stat.label}
            tone={stat.tone}
            value={stat.value}
          />
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <StoreProducts />
        <OrderStatus />
      </div>
    </div>
  )
}
