"use client"

import { useState } from "react"

import {
  filterTransactions,
  formatAdminMoney,
  type Transaction,
  type TransactionStatus,
} from "@/lib/admin-data"
import type { AdminOrderSummary } from "@/lib/dashboard-api"
import { cn } from "@/lib/utils"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"

const STATUS_STYLES: Record<TransactionStatus, string> = {
  Success: "bg-[#e6f7eb] text-[#15803d]",
  Pending: "bg-[#fff3e0] text-[#c2660a]",
  Failed: "bg-[#feecec] text-[#dc2626]",
}

type RecentTransactionsProps = {
  orders: AdminOrderSummary[]
}

type DisplayOrder = Transaction & { amountText: string }

function toDisplayOrder(order: AdminOrderSummary): DisplayOrder {
  const status: TransactionStatus =
    order.paymentStatus === "paid"
      ? "Success"
      : order.paymentStatus === "unpaid"
        ? "Pending"
        : "Failed"

  return {
    id: order.id,
    orderId: `#${order.id.slice(-8).toUpperCase()}`,
    customer: order.customer?.name?.trim() || "—",
    amount: Number(order.pricing.total.amount) || 0,
    amountText: formatAdminMoney(
      order.pricing.total.amount,
      order.pricing.currency,
    ),
    status,
  }
}

export function RecentTransactions({ orders }: RecentTransactionsProps) {
  const { query } = useDashboardSearch()
  const [showAll, setShowAll] = useState(false)

  const transactions = orders.map(toDisplayOrder)
  const byId = new Map(transactions.map((item) => [item.id, item]))
  const matches = filterTransactions(transactions, query)
    .map((item) => byId.get(item.id))
    .filter((item): item is DisplayOrder => Boolean(item))
  const isSearching = query.trim().length > 0
  const rows = isSearching || showAll ? matches : matches.slice(0, 4)

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">
            Recent Orders
          </h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            Latest 5 orders placed on the platform
          </p>
        </div>
        {!isSearching && matches.length > 4 && (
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

      {orders.length === 0 ? (
        <div className="flex min-h-[140px] items-center justify-center text-[12px] text-[#87978c]">
          No orders have been placed yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                <th className="pb-2.5 pr-3 font-semibold">Order ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Short Ref</th>
                <th className="pb-2.5 pr-3 font-semibold">Customer Name</th>
                <th className="pb-2.5 pr-3 font-semibold">Amount</th>
                <th className="pb-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((transaction) => (
                <tr
                  className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                  key={transaction.id}
                >
                  <td className="py-3 pr-3 font-medium">{transaction.id}</td>
                  <td className="py-3 pr-3">{transaction.orderId}</td>
                  <td className="py-3 pr-3">{transaction.customer}</td>
                  <td className="py-3 pr-3 font-semibold">
                    {transaction.amountText}
                  </td>
                  <td className="py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                        STATUS_STYLES[transaction.status],
                      )}
                    >
                      {transaction.status}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    className="py-8 text-center text-[12px] text-[#87978c]"
                    colSpan={5}
                  >
                    No orders match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
