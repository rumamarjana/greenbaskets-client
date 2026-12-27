"use client"

import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { errorMessage, formatCartMoney } from "@/lib/cart-api"
import { fetchCustomerOrders, type OrderRecord } from "@/lib/order-api"
import { cn } from "@/lib/utils"

function formatOrderDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
      })
}

function matchesQuery(order: OrderRecord, query: string): boolean {
  if (!query) return true
  const haystack = [
    order.id,
    order.orderStatus,
    order.paymentStatus,
    order.pricing.total.amount,
    ...order.items.flatMap((item) => [item.name, String(item.quantity)]),
  ]
    .join(" ")
    .toLowerCase()
  return haystack.includes(query)
}

export function CustomerOrdersView() {
  const { query } = useDashboardSearch()
  const [orders, setOrders] = useState<OrderRecord[] | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCustomerOrders()
      .then((loaded) => {
        if (!cancelled) {
          setOrders(loaded)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(errorMessage(cause, "We couldn't load your orders."))
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const retryLoadOrders = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setOrders(await fetchCustomerOrders())
    } catch (cause) {
      setError(errorMessage(cause, "We couldn't load your orders."))
    } finally {
      setIsLoading(false)
    }
  }, [])

  const normalizedQuery = query.trim().toLowerCase()
  const visibleOrders = orders?.filter((order) =>
    matchesQuery(order, normalizedQuery),
  )

  return (
    <div className="mx-auto w-full max-w-290 space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#162b20] sm:text-[26px]">
          My Orders
        </h1>
        <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
          Review your orders, payment status, and order details.
        </p>
      </div>

      {isLoading && !orders ? (
        <div
          aria-busy="true"
          className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]"
          role="status"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Loading your orders...
        </div>
      ) : error && !orders ? (
        <div
          aria-live="assertive"
          className="flex flex-col gap-3 rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-6 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[#b42318]"
              size={20}
            />
            <div>
              <p className="text-[13px] font-semibold text-[#b42318]">
                We couldn&apos;t load your orders
              </p>
              <p className="mt-1 text-[12px] text-[#912018]">{error}</p>
            </div>
          </div>
          <button
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] hover:bg-[#fff5f5]"
            onClick={() => void retryLoadOrders()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} />
            Try again
          </button>
        </div>
      ) : orders && orders.length === 0 ? (
        <div className="rounded-2xl border border-[#e6eee7] bg-white p-8 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)]">
          <p className="text-[15px] font-bold text-[#162b20]">No orders yet</p>
          <p className="mt-2 text-[12px] text-[#7a8b80]">
            Once you place an order, it will appear here.
          </p>
          <Link
            className="mt-5 inline-flex rounded-lg bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white hover:bg-[#1d683b]"
            href="/shop"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <section className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)] sm:p-6">
          {visibleOrders && visibleOrders.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#87978c]">
              No orders match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-205 border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                    <th className="pb-2.5 pr-3 font-semibold">Order ID</th>
                    <th className="pb-2.5 pr-3 font-semibold">Date</th>
                    <th className="pb-2.5 pr-3 font-semibold">Products</th>
                    <th className="pb-2.5 pr-3 font-semibold">Total Amount</th>
                    <th className="pb-2.5 pr-3 font-semibold">Payment Status</th>
                    <th className="pb-2.5 pr-3 font-semibold">Order Status</th>
                    <th className="pb-2.5 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders?.map((order) => (
                    <tr
                      className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                      key={order.id}
                    >
                      <td className="py-3 pr-3 font-mono font-semibold text-[#1b3023]">
                        {order.id}
                      </td>
                      <td className="py-3 pr-3">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="py-3 pr-3">
                        <ul className="space-y-0.5">
                          {order.items.map((item) => (
                            <li
                              key={`${item.productId}-${item.quantity}`}
                            >
                              {item.quantity} × {item.name || "Product"}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3 pr-3 font-semibold">
                        {formatCartMoney(order.pricing.total, order.pricing.currency) || "—"}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={cn(
                            "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                            order.paymentStatus === "paid"
                              ? "bg-[#e6f7eb] text-[#15803d]"
                              : "bg-[#fff3e0] text-[#c2660a]",
                          )}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="inline-flex rounded-md bg-[#eef2ff] px-2 py-0.5 text-[10px] font-semibold text-[#4338ca]">
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="py-3">
                        <Link
                          className="inline-flex rounded-md bg-[#14532d] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1d683b]"
                          href={`/dashboard/customer/my-orders/${order.id}`}
                        >
                          View details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
