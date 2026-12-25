"use client"

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { useCart } from "@/components/cart/cart-provider"
import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { authClient } from "@/lib/auth-client"
import { errorMessage, formatCartMoney } from "@/lib/cart-api"
import { isCustomerRole } from "@/lib/dashboard-roles"
import { buildCreateOrderInput, createOrder } from "@/lib/order-api"

const inputClassName =
  "mt-1.5 w-full rounded-lg border border-[#d8e5da] bg-white px-3 py-2.5 text-[13px] text-[#162b20] outline-none transition-colors placeholder:text-[#9aaba0] focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/15"

function CheckoutMessage({
  title,
  message,
  href,
  linkLabel,
}: {
  title: string
  message: string
  href?: string
  linkLabel?: string
}) {
  return (
    <div className="mx-auto my-10 w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-[#e6eee7] bg-white p-6 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-8">
      <h1 className="text-[17px] font-bold text-[#162b20]">{title}</h1>
      <p className="mt-2 text-[12px] leading-relaxed text-[#7a8b80]">
        {message}
      </p>
      {href && linkLabel && (
        <Link
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-[#1d683b]"
          href={href}
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" size={14} />
        </Link>
      )}
    </div>
  )
}

function Field({
  id,
  label,
  name,
  type = "text",
  required = false,
  defaultValue,
  placeholder,
  autoComplete,
  minLength,
  maxLength,
  pattern,
}: {
  id: string
  label: string
  name: string
  type?: string
  required?: boolean
  defaultValue?: string
  placeholder?: string
  autoComplete?: string
  minLength?: number
  maxLength?: number
  pattern?: string
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="text-[12px] font-semibold text-[#4c6053]">
        {label}
        {required ? " *" : ""}
      </span>
      <input
        autoComplete={autoComplete}
        className={inputClassName}
        defaultValue={defaultValue}
        id={id}
        maxLength={maxLength}
        minLength={minLength}
        name={name}
        pattern={pattern}
        placeholder={placeholder}
        required={required}
        type={type}
      />
    </label>
  )
}

export function CheckoutView() {
  const {
    cart,
    items,
    count,
    total,
    currency,
    isLoading,
    error,
    refresh,
    refreshQuote,
    clearCart,
  } = useCart()
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const {
    access,
    isPending: accessPending,
    error: accessError,
    refresh: refreshAccess,
  } = useDashboardAccess()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)
  const quotedCartId = useRef<string | null>(null)

  useEffect(() => {
    if (!cart || quotedCartId.current === cart.id) {
      return
    }
    quotedCartId.current = cart.id
    void refreshQuote()
  }, [cart, refreshQuote])

  const displayCurrency = currency || cart?.quote.currency || "BDT"
  const hasUnavailableItems = items.some((line) => !line.available)
  const showPricingChanges = cart?.quote.hasChanges === true

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)

    const input = buildCreateOrderInput(new FormData(event.currentTarget), items)
    if (!input) {
      setSubmitError("Please complete the required delivery details.")
      return
    }

    setIsSubmitting(true)
    try {
      const order = await createOrder(input)
      setOrderId(order.id)
      await clearCart()
    } catch (cause) {
      setSubmitError(
        errorMessage(cause, "We couldn't place your order. Please try again."),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sessionPending || (session?.user && accessPending)) {
    return (
      <main
        aria-busy="true"
        className="mx-auto w-full max-w-290 px-4 py-6 sm:px-6 sm:py-8"
        role="status"
      >
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]">
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Preparing checkout...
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
          message="Sign in as a customer to enter your delivery details and place an order."
          title="Sign in to check out"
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
            Unable to verify checkout access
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
          message="Checkout is available only to customer accounts."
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
            Checkout
          </h1>
          <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
            Enter your delivery details to place your order.
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14532d] hover:underline"
          href="/cart"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          Back to cart
        </Link>
      </div>

      {orderId ? (
        <div
          aria-live="polite"
          className="mx-auto max-w-xl rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-6 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-8"
          role="status"
        >
          <CheckCircle2
            aria-hidden="true"
            className="mx-auto text-[#15803d]"
            size={36}
          />
          <h2 className="mt-4 text-[18px] font-bold text-[#14532d]">
            Order placed successfully
          </h2>
          <p className="mt-2 text-[12px] text-[#4c6053]">
            Your order has been saved. Payment has not been processed yet.
          </p>
          <p className="mt-4 rounded-lg border border-[#bbf7d0] bg-white px-4 py-3 text-[12px] text-[#162b20]">
            Order ID: <strong className="font-mono">{orderId}</strong>
          </p>
          <Link
            className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-[#1d683b]"
            href="/shop"
          >
            Continue shopping
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
      ) : isLoading && !cart ? (
        <div
          aria-busy="true"
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          role="status"
        >
          <div className="h-96 animate-pulse rounded-2xl border border-[#e6eee7] bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#e6eee7] bg-white" />
        </div>
      ) : error && items.length === 0 ? (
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
                We couldn&apos;t load your cart
              </p>
              <p className="mt-1 text-[12px] text-[#912018]">{error}</p>
            </div>
          </div>
          <button
            className="rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] hover:bg-[#fff5f5]"
            onClick={refresh}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <CheckoutMessage
          href="/shop"
          linkLabel="Browse products"
          message="Add items to your cart before checking out."
          title="Your cart is empty"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <form
            className="space-y-5 rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-6"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <div>
              <h2 className="text-[15px] font-bold text-[#162b20]">
                Delivery address
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field
                    autoComplete="address-line1"
                    id="line1"
                    label="Address line 1"
                    maxLength={200}
                    minLength={3}
                    name="line1"
                    placeholder="12 Green Road"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Field
                    autoComplete="address-line2"
                    id="line2"
                    label="Address line 2"
                    maxLength={200}
                    name="line2"
                    placeholder="Apartment, floor, or landmark"
                  />
                </div>
                <Field
                  autoComplete="address-level2"
                  id="city"
                  label="City"
                  maxLength={100}
                  minLength={2}
                  name="city"
                  placeholder="Dhaka"
                  required
                />
                <Field
                  autoComplete="address-level1"
                  id="region"
                  label="Region"
                  maxLength={100}
                  name="region"
                  placeholder="Dhaka Division"
                />
                <Field
                  autoComplete="postal-code"
                  id="postalCode"
                  label="Postal code"
                  maxLength={20}
                  minLength={3}
                  name="postalCode"
                  pattern="[A-Za-z0-9][A-Za-z0-9 -]*[A-Za-z0-9]"
                  placeholder="1207"
                  required
                />
                <Field
                  autoComplete="country"
                  defaultValue="BD"
                  id="country"
                  label="Country (ISO code)"
                  maxLength={2}
                  minLength={2}
                  name="country"
                  pattern="[A-Za-z]{2}"
                  placeholder="BD"
                  required
                />
              </div>
            </div>

            <div className="border-t border-[#e6eee7] pt-5">
              <h2 className="text-[15px] font-bold text-[#162b20]">
                Contact details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field
                  autoComplete="name"
                  defaultValue={session.user.name ?? ""}
                  id="contactName"
                  label="Full name"
                  maxLength={100}
                  minLength={2}
                  name="contactName"
                  placeholder="Fresh Shopper"
                  required
                />
                <Field
                  autoComplete="tel"
                  id="contactPhone"
                  label="Phone number"
                  maxLength={20}
                  minLength={7}
                  name="contactPhone"
                  pattern="\+?[0-9\s()-]+"
                  placeholder="+8801712345678"
                  required
                />
                <div className="sm:col-span-2">
                  <Field
                    autoComplete="email"
                    defaultValue={session.user.email ?? ""}
                    id="contactEmail"
                    label="Email"
                    maxLength={254}
                    name="contactEmail"
                    placeholder="you@example.com"
                    type="email"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Field
                    id="instructions"
                    label="Delivery instructions"
                    maxLength={500}
                    name="instructions"
                    placeholder="Leave at the door"
                  />
                </div>
              </div>
            </div>

            {showPricingChanges && (
              <div
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-4 py-3 text-[12px] font-medium text-[#9a3412]"
                role="status"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
                <span>
                  Prices or stock changed since you last viewed your cart. The
                  order will use the latest authoritative catalog prices.
                </span>
              </div>
            )}

            {hasUnavailableItems && (
              <div
                className="flex items-start gap-2.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
                role="alert"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
                <span>Remove unavailable items from your cart before ordering.</span>
              </div>
            )}

            {submitError && (
              <div
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
                role="alert"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
                <span className="flex-1">{submitError}</span>
                <button
                  className="shrink-0 font-bold underline"
                  onClick={() => setSubmitError(null)}
                  type="button"
                >
                  Dismiss
                </button>
              </div>
            )}

            <button
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532d] px-4 py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#1d683b] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              disabled={isSubmitting || hasUnavailableItems}
              type="submit"
            >
              {isSubmitting ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              {isSubmitting ? "Placing order..." : "Place Order"}
            </button>
            <p className="text-center text-[11px] font-medium text-[#7a8b80]">
              Payment is not collected at this step.
            </p>
          </form>

          <aside className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="text-[15px] font-bold text-[#162b20]">
              Order Summary
            </h2>
            <ul className="mt-4 space-y-3 border-b border-[#e6eee7] pb-4">
              {items.map((line) => (
                <li
                  className="flex items-start justify-between gap-3 text-[12px]"
                  key={line.productId}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#162b20]">
                      {line.name || "Unavailable product"}
                    </p>
                    <p className="mt-0.5 text-[#7a8b80]">
                      {line.quantity} x{" "}
                      {formatCartMoney(line.currentUnitPrice, displayCurrency)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-[#162b20]">
                    {formatCartMoney(line.lineTotal, displayCurrency) || "—"}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-[#4c6053]">
                  Items ({count} {count === 1 ? "item" : "items"})
                </dt>
                <dd className="font-semibold text-[#162b20]">
                  {formatCartMoney(total, displayCurrency) || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#e6eee7] pt-3 text-[15px] font-bold text-[#162b20]">
                <dt>Estimated total</dt>
                <dd>{formatCartMoney(total, displayCurrency) || "—"}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-[#7a8b80]">
              The final total is confirmed from the catalog when you place the
              order. Payment will be handled separately.
            </p>
          </aside>
        </div>
      )}
    </main>
  )
}
