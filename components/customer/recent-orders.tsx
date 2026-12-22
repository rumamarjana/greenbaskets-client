"use client"

import Link from "next/link"
import { useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { formatCurrency } from "@/lib/admin-data"
import {
  filterCustomerOrders,
  RECENT_CUSTOMER_ORDERS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/customer-data"
import { cn } from "@/lib/utils"

const PAYMENT_STYLES: Record<PaymentStatus, string> = {
  Paid: "bg-[#e6f7eb] text-[#15803d]",
  Pending: "bg-[#fff3e0] text-[#c2660a]",
  Failed: "bg-[#feecec] text-[#dc2626]",
}

const ORDER_STYLES: Record<OrderStatus, string> = {
  Processing: "bg-[#fff3e0] text-[#c2660a]",
  Delivered: "bg-[#e6f7eb] text-[#15803d]",
  Pending: "bg-[#eef2ff] text-[#4338ca]",
  Cancelled: "bg-[#feecec] text-[#dc2626]",
}

export function RecentOrders() {
  const { query } = useDashboardSearch()
  const [showAll, setShowAll] = useState(false)

  const matches = filterCustomerOrders(RECENT_CUSTOMER_ORDERS, query)
  const isSearching = query.trim().length > 0
  const rows = isSearching || showAll ? matches : matches.slice(0, 3)

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold text-[#1b3023]">Recent Orders</h2>
        {!isSearching && matches.length > 3 && (
          <button
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5f7266] transition-colors hover:text-[#14532d]"
            onClick={() => setShowAll((current) => !current)}
            type="button"
          >
            {showAll ? "Show Less" : "View All"}
            <span aria-hidden="true">{showAll ? "←" : "→"}</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[610px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
              <th className="pb-2.5 pr-3 font-semibold">Order #</th>
              <th className="pb-2.5 pr-3 font-semibold">Date</th>
              <th className="pb-2.5 pr-3 font-semibold">Total Amount</th>
              <th className="pb-2.5 pr-3 font-semibold">Payment Status</th>
              <th className="pb-2.5 pr-3 font-semibold">Order Status</th>
              <th className="pb-2.5 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr
                className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                key={order.id}
              >
                <td className="py-3 pr-3 font-semibold text-[#1b3023]">
                  {order.id}
                </td>
                <td className="py-3 pr-3">{order.date}</td>
                <td className="py-3 pr-3 font-semibold">
                  {formatCurrency(order.amount)}
                </td>
                <td className="py-3 pr-3">
                  <span
                    className={cn(
                      "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                      PAYMENT_STYLES[order.paymentStatus],
                    )}
                  >
                    {order.paymentStatus}
                  </span>
                </td>
                <td className="py-3 pr-3">
                  <span
                    className={cn(
                      "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                      ORDER_STYLES[order.orderStatus],
                    )}
                  >
                    {order.orderStatus}
                  </span>
                </td>
                <td className="py-3">
                  <Link
                    className="inline-flex rounded-md bg-[#14532d] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1d683b]"
                    href="/dashboard/customer/my-orders"
                  >
                    Track
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  className="py-8 text-center text-[12px] text-[#87978c]"
                  colSpan={6}
                >
                  No orders match &ldquo;{query}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
