 "use client"

import { AlertCircle, ArrowLeft, LoaderCircle, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { errorMessage, formatCartMoney } from "@/lib/cart-api"
import { fetchOrder, type OrderRecord } from "@/lib/order-api"

export function CustomerOrderView({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchOrder(orderId)
      .then((loaded) => {
        if (!cancelled) {
          setOrder(loaded)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(errorMessage(cause, "We couldn't load your order."))
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [orderId])

  const retryLoadOrder = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setOrder(await fetchOrder(orderId))
    } catch (cause) {
      setError(errorMessage(cause, "We couldn't load your order."))
    } finally {
      setIsLoading(false)
    }
  }, [orderId])

  return (
    <div className="mx-auto w-full max-w-290 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#162b20] sm:text-[26px]">
            My Order
          </h1>
          <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
            Your order details and payment status.
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14532d] hover:underline"
          href="/dashboard/customer/my-orders"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          Back to My Orders
        </Link>
      </div>

      {isLoading && !order ? (
        <div
          aria-busy="true"
          className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]"
          role="status"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Loading order details...
        </div>
      ) : error && !order ? (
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
                We couldn&apos;t load this order
              </p>
              <p className="mt-1 text-[12px] text-[#912018]">{error}</p>
            </div>
          </div>
          <button
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] hover:bg-[#fff5f5]"
            onClick={() => void retryLoadOrder()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} />
            Try again
          </button>
        </div>
      ) : order ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <section className="space-y-5 rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6eee7] pb-4">
              <div>
                <p className="text-[11px] font-semibold text-[#7a8b80]">
                  Order ID
                </p>
                <p className="mt-1 font-mono text-[13px] font-bold text-[#162b20]">
                  {order.id}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-[#eef2ff] px-2.5 py-1 text-[11px] font-semibold text-[#4338ca]">
                  {order.orderStatus}
                </span>
                <span className="rounded-md bg-[#e6f7eb] px-2.5 py-1 text-[11px] font-semibold text-[#15803d]">
                  {order.paymentStatus}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-[15px] font-bold text-[#162b20]">
                Order details
              </h2>
              <ul className="mt-3 divide-y divide-[#f2f5f2]">
                {order.items.map((item) => (
                  <li
                    className="flex items-start justify-between gap-3 py-3 text-[12px]"
                    key={`${item.productId}-${item.quantity}`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#162b20]">
                        {item.name || "Product"}
                      </p>
                      <p className="mt-0.5 text-[#7a8b80]">
                        {item.quantity} x{" "}
                        {formatCartMoney(item.unitPrice, order.pricing.currency)}
                        {item.unit ? ` / ${item.unit}` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-[#162b20]">
                      {formatCartMoney(item.lineTotal, order.pricing.currency) || "—"}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#e6eee7] pt-4 text-[12px] text-[#4c6053]">
              <h2 className="text-[15px] font-bold text-[#162b20]">
                Delivery details
              </h2>
              <p className="mt-2">
                {order.deliveryDetails.address.line1}
                {order.deliveryDetails.address.line2
                  ? `, ${order.deliveryDetails.address.line2}`
                  : ""}
                , {order.deliveryDetails.address.city}
                {order.deliveryDetails.address.region
                  ? `, ${order.deliveryDetails.address.region}`
                  : ""}{" "}
                {order.deliveryDetails.address.postalCode},{" "}
                {order.deliveryDetails.address.country}
              </p>
              <p className="mt-1">
                {order.deliveryDetails.contact.name} ·{" "}
                {order.deliveryDetails.contact.phone}
              </p>
              {order.deliveryDetails.instructions && (
                <p className="mt-1 text-[#7a8b80]">
                  Instructions: {order.deliveryDetails.instructions}
                </p>
              )}
            </div>
          </section>

          <aside className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="text-[15px] font-bold text-[#162b20]">
              Order Summary
            </h2>
            <dl className="mt-5 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-[#4c6053]">Subtotal</dt>
                <dd className="font-semibold text-[#162b20]">
                  {formatCartMoney(order.pricing.subtotal, order.pricing.currency) || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#e6eee7] pt-3 text-[15px] font-bold text-[#162b20]">
                <dt>Total amount</dt>
                <dd>
                  {formatCartMoney(order.pricing.total, order.pricing.currency) || "—"}
                </dd>
              </div>
            </dl>
            <Link
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#14532d] px-4 py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#1d683b]"
              href="/shop"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      ) : null}
    </div>
  )
}
