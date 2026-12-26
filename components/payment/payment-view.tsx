"use client"

import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  LoaderCircle,
  RefreshCw,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { CheckoutMessage } from "@/components/checkout/checkout-view"
import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { authClient } from "@/lib/auth-client"
import { errorMessage, formatCartMoney } from "@/lib/cart-api"
import { isCustomerRole } from "@/lib/dashboard-roles"
import { fetchOrder, type OrderRecord } from "@/lib/order-api"
import { initPayment } from "@/lib/payment-api"

export function PaymentView({ orderId }: { orderId: string }) {
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const {
    access,
    isPending: accessPending,
    error: accessError,
    refresh: refreshAccess,
  } = useDashboardAccess()
  const [order, setOrder] = useState<OrderRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [payNotice, setPayNotice] = useState<string | null>(null)
  const [isPaying, setIsPaying] = useState(false)

  useEffect(() => {
    if (sessionPending || (session?.user && accessPending)) {
      return
    }
    if (!session?.user || !access || access.role !== "CUSTOMER") {
      return
    }

    let cancelled = false
    fetchOrder(orderId)
      .then((loaded) => {
        if (!cancelled) setOrder(loaded)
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
  }, [sessionPending, session?.user, accessPending, access, orderId])

  const handlePayNow = useCallback(async () => {
    if (!order) return
    setPayNotice(null)
    setIsPaying(true)
    try {
      const gatewayUrl = await initPayment({
        orderId: order.id,
        items: order.items.map(({ productId, quantity }) => ({
          productId,
          quantity,
        })),
        deliveryDetails: order.deliveryDetails,
      })
      window.location.assign(gatewayUrl)
    } catch (cause) {
      setPayNotice(
        errorMessage(cause, "We couldn't start payment. Please try again."),
      )
    } finally {
      setIsPaying(false)
    }
  }, [order])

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

  if (sessionPending || (session?.user && accessPending)) {
    return (
      <main
        aria-busy="true"
        className="mx-auto w-full max-w-290 px-4 py-6 sm:px-6 sm:py-8"
        role="status"
      >
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]">
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Preparing payment...
        </div>
      </main>
    )
  }

  if (!session?.user) {
    return (
      <main>
        <CheckoutMessage
          href="/auth/sign-in"
          linkLabel="Sign in"
          message="Sign in as the customer who placed this order to review and pay for it."
          title="Sign in to continue"
        />
      </main>
    )
  }

  if (!access) {
    return (
      <main>
        <div
          className="mx-auto my-10 w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-[#e6eee7] bg-white p-6 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-8"
          role="alert"
        >
          <h1 className="text-[17px] font-bold text-[#162b20]">
            Unable to verify payment access
          </h1>
          <p className="mt-2 text-[12px] leading-relaxed text-[#7a8b80]">
            {accessError ?? "We could not verify your account permissions."}
          </p>
          <button
            className="mt-5 rounded-lg bg-[#14532d] px-4 py-2.5 text-[12px] font-bold text-white hover:bg-[#1d683b]"
            onClick={refreshAccess}
            type="button"
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  if (access.role !== "CUSTOMER" || !isCustomerRole(session.user.role)) {
    return (
      <main>
        <CheckoutMessage
          href={access.dashboardPath}
          linkLabel="Go to my dashboard"
          message="Payment is available only to customer accounts."
          title="Customer access required"
        />
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-290 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#162b20] sm:text-[26px]">
            Payment
          </h1>
          <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
            Review your order details and total amount before paying.
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14532d] hover:underline"
          href="/shop"
        >
          Continue shopping
          <ArrowRight aria-hidden="true" size={14} />
        </Link>
      </div>

      {isLoading && !order ? (
        <div
          aria-busy="true"
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          role="status"
        >
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]">
            <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
            Loading order details...
          </div>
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
                <span className="rounded-md bg-[#fff3e0] px-2.5 py-1 text-[11px] font-semibold text-[#c2660a]">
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

            {payNotice && (
              <div
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
                role="alert"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
                <span className="flex-1">{payNotice}</span>
                <button
                  className="shrink-0 font-bold underline"
                  onClick={() => setPayNotice(null)}
                  type="button"
                >
                  Dismiss
                </button>
              </div>
            )}
          </section>

          <aside className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="text-[15px] font-bold text-[#162b20]">
              Payment Summary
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

            <button
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532d] px-4 py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#1d683b] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              disabled={isPaying}
              onClick={() => void handlePayNow()}
              type="button"
            >
              {isPaying ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              ) : (
                <CreditCard aria-hidden="true" size={16} />
              )}
              {isPaying ? "Starting payment..." : "Pay Now"}
            </button>
            <p className="mt-3 text-center text-[11px] font-medium text-[#7a8b80]">
              You will be redirected to the payment gateway to complete payment.
            </p>
          </aside>
        </div>
      ) : null}
    </main>
  )
}
