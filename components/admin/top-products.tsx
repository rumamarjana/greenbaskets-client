"use client"

import { formatAdminMoney } from "@/lib/admin-data"
import type { AdminTopProduct } from "@/lib/dashboard-api"

type TopProductsProps = {
  products: AdminTopProduct[]
}

export function TopProducts({ products }: TopProductsProps) {
  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">
            Top-Selling Products
          </h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            Ranked by units sold across all orders
          </p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="flex min-h-[160px] items-center justify-center text-[12px] text-[#87978c]">
          No product sales recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[380px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                <th className="pb-2.5 pr-3 font-semibold">#</th>
                <th className="pb-2.5 pr-3 font-semibold">Product</th>
                <th className="pb-2.5 pr-3 font-semibold">Units Sold</th>
                <th className="pb-2.5 font-semibold">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product, index) => (
                <tr
                  className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                  key={`${product.productId}-${product.name}-${index}`}
                >
                  <td className="py-3 pr-3 font-bold text-[#87978c]">
                    {index + 1}
                  </td>
                  <td className="py-3 pr-3 font-semibold">{product.name}</td>
                  <td className="py-3 pr-3">
                    {product.unitsSold.toLocaleString("en-US")}
                  </td>
                  <td className="py-3 font-semibold">
                    {formatAdminMoney(
                      product.revenue.amount,
                      product.revenue.currency,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
