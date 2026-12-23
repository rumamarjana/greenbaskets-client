"use client"

import {
  AlertCircle,
  ArrowRight,
  LoaderCircle,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { useCart } from "@/components/cart/cart-provider"
import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { authClient } from "@/lib/auth-client"
import {
  formatCartMoney,
  type CartQuoteLine,
} from "@/lib/cart-api"
import { isCustomerRole } from "@/lib/dashboard-roles"
import { resolveProductFallbackSrc } from "@/lib/product-api"

function CartError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      aria-live="assertive"
      className="flex flex-col gap-3 rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-6 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-[#b42318]" size={20} />
        <div>
          <p className="text-[13px] font-semibold text-[#b42318]">
            We couldn&apos;t load your cart
          </p>
          <p className="mt-1 text-[12px] text-[#912018]">{message}</p>
        </div>
      </div>
      <button
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] transition-colors hover:bg-[#fff5f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b42318]"
        onClick={onRetry}
        type="button"
      >
        <RefreshCw aria-hidden="true" size={14} />
        Try again
      </button>
    </div>
  )
}

function CartLoadingState() {
  return (
    <div aria-busy="true" className="space-y-6" role="status">
      <div className="flex items-center gap-2 text-[12px] font-medium text-[#7a8b80]">
        <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
        Loading your cart...
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <div
              className="flex animate-pulse gap-4 rounded-2xl border border-[#e6eee7] bg-white p-4"
              key={index}
            >
              <div className="size-20 shrink-0 rounded-xl bg-[#eef4ef] sm:size-24" />
              <div className="flex flex-1 flex-col justify-center gap-3">
                <div className="h-4 w-1/2 rounded bg-[#eef4ef]" />
                <div className="h-3 w-1/4 rounded bg-[#eef4ef]" />
              </div>
              <div className="hidden h-9 w-24 rounded-lg bg-[#eef4ef] sm:block" />
            </div>
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[#e6eee7] bg-white p-5" />
      </div>
    </div>
  )
}

function CartAccessMessage({
  title,
  message,
  href,
  linkLabel,
  onRetry,
}: {
  title: string
  message: string
  href?: string
  linkLabel?: string
  onRetry?: () => void
}) {
  return (
    <div
      className="mx-auto my-10 w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-[#e6eee7] bg-white p-6 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-8"
      role={onRetry ? "alert" : undefined}
    >
      <h1 className="text-[17px] font-bold text-[#162b20]">{title}</h1>
      <p className="mt-2 text-[12px] leading-relaxed text-[#7a8b80]">{message}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button
            className="rounded-lg bg-[#14532d] px-4 py-2.5 text-[12px] font-bold text-white hover:bg-[#1d683b]"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        )}
        {href && linkLabel && (
          <Link
            className="rounded-lg border border-[#d8e5da] px-4 py-2.5 text-[12px] font-bold text-[#14532d] hover:bg-[#f2f7f2]"
            href={href}
          >
            {linkLabel}
          </Link>
        )}
      </div>
    </div>
  )
}

function CartEmptyState({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="rounded-2xl border border-[#e6eee7] bg-white px-6 py-14 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)]">
      <div className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-[#eef7f0]">
        <Image
          alt=""
          height={48}
          src="/grocery-bag.svg"
          unoptimized
          width={48}
        />
      </div>
      <h2 className="text-[17px] font-bold text-[#162b20]">
        {signedIn ? "Your cart is empty" : "Sign in to view your cart"}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-[#7a8b80]">
        {signedIn
          ? "Looks like you haven't added any groceries yet. Explore fresh picks and add them to your cart."
          : "Your cart is saved to your customer account so you can review quantities and checkout anytime."}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!signedIn && (
          <Link
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-[#1d683b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
            href="/auth/sign-in"
          >
            Sign in
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        )}
        <Link
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8e5da] bg-white px-5 py-2.5 text-[12px] font-bold text-[#14532d] transition-colors hover:bg-[#f2f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
          href="/shop"
        >
          <ShoppingBag aria-hidden="true" size={14} />
          Browse products
        </Link>
      </div>
    </div>
  )
}

function CartLineItem({
  line,
  currency,
  disabled,
  onChangeQuantity,
  onRemove,
}: {
  line: CartQuoteLine
  currency: string
  disabled: boolean
  onChangeQuantity: (productId: string, quantity: number) => void
  onRemove: (productId: string) => void
}) {
  const productHref = `/products/${encodeURIComponent(line.productId)}`
  const fallbackSrc = resolveProductFallbackSrc(line.name)
  const unitPrice = formatCartMoney(line.currentUnitPrice, currency)

  return (
    <li className="rounded-2xl border border-[#e6eee7] bg-white p-3 shadow-[0_4px_18px_rgba(20,83,45,0.03)] sm:p-4">
      <div className="flex gap-3 sm:gap-4">
        <Link
          className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#f7fbf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] sm:size-24"
          href={productHref}
        >
          <CategoryImage
            alt={line.name || "Product image"}
            className="size-full object-contain p-1.5"
            fallbackSrc={fallbackSrc}
            height={96}
            imageKey={line.imageKey ?? fallbackSrc}
            width={96}
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <Link
              className="block truncate text-[13px] font-semibold text-[#162b20] hover:text-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              href={productHref}
            >
              {line.name || "Unavailable product"}
            </Link>
            <p className="mt-1 text-[12px] font-medium text-[#4c6053]">
              {unitPrice || "Price on request"}
              {line.unit ? ` / ${line.unit}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {line.changed && (
                <span className="rounded-md bg-[#fff7ed] px-2 py-0.5 text-[10px] font-semibold text-[#c2410c]">
                  Price updated
                </span>
              )}
              {!line.available && (
                <span className="rounded-md bg-[#fef2f2] px-2 py-0.5 text-[10px] font-semibold text-[#b42318]">
                  Unavailable
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <div className="inline-flex items-center rounded-lg border border-[#d8e5da] bg-[#f7fbf7]">
              <button
                aria-label={`Decrease quantity of ${line.name}`}
                className="grid size-8 place-items-center rounded-l-lg text-[#14532d] transition-colors hover:bg-[#e6f6ea] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                disabled={disabled || !line.available || line.quantity <= 1}
                onClick={() => onChangeQuantity(line.productId, line.quantity - 1)}
                type="button"
              >
                <Minus aria-hidden="true" size={14} />
              </button>
              <span
                aria-live="polite"
                className="min-w-9 text-center text-[12px] font-bold text-[#162b20]"
              >
                {line.quantity}
              </span>
              <button
                aria-label={`Increase quantity of ${line.name}`}
                className="grid size-8 place-items-center rounded-r-lg text-[#14532d] transition-colors hover:bg-[#e6f6ea] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                disabled={disabled || !line.available || line.quantity >= 1000}
                onClick={() => onChangeQuantity(line.productId, line.quantity + 1)}
                type="button"
              >
                <Plus aria-hidden="true" size={14} />
              </button>
            </div>

            <p className="min-w-[80px] text-right text-[13px] font-bold text-[#162b20]">
              {formatCartMoney(line.lineTotal, currency) || "—"}
            </p>

            <button
              aria-label={`Remove ${line.name} from cart`}
              className="grid size-8 place-items-center rounded-lg text-[#7a8b80] transition-colors hover:bg-[#fef2f2] hover:text-[#b42318] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b42318]"
              disabled={disabled}
              onClick={() => onRemove(line.productId)}
              type="button"
            >
              <Trash2 aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}

export function CartView() {
  const {
    cart,
    items,
    count,
    subtotal,
    total,
    currency,
    isLoading,
    isMutating,
    error,
    refresh,
    refreshQuote,
    updateQuantity,
    removeItem,
    clearError,
  } = useCart()
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const {
    access,
    isPending: accessPending,
    error: accessError,
    refresh: refreshAccess,
  } = useDashboardAccess()
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null)

  const hasUnavailableItems = items.some((line) => !line.available)
  const displayCurrency = currency || cart?.quote.currency || "BDT"

  async function handleProceedToCheckout() {
    setCheckoutNotice(null)
    const refreshed = await refreshQuote()
    if (refreshed) {
      setCheckoutNotice(
        "Your cart has been re-priced from the latest catalog. Checkout is coming soon.",
      )
    }
  }

  if (sessionPending || (session?.user && accessPending)) {
    return (
      <main className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8">
        <CartLoadingState />
      </main>
    )
  }

  if (session?.user && !access) {
    return (
      <main>
        <CartAccessMessage
          message={accessError ?? "We could not verify your account permissions."}
          onRetry={refreshAccess}
          title="Unable to verify cart access"
        />
      </main>
    )
  }

  if (
    session?.user &&
    (access?.role !== "CUSTOMER" || !isCustomerRole(session.user.role))
  ) {
    return (
      <main>
        <CartAccessMessage
          href={access?.dashboardPath}
          linkLabel="Go to my dashboard"
          message="The cart is available only to customer accounts."
          title="Customer access required"
        />
      </main>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#162b20] sm:text-[26px]">
            Your Cart
          </h1>
          <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
            {isLoading
              ? "Loading your items..."
              : `${count} ${count === 1 ? "item" : "items"} in your cart`}
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14532d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
          href="/shop"
        >
          Continue shopping
          <ArrowRight aria-hidden="true" size={14} />
        </Link>
      </div>

      {isLoading && !cart ? (
        <CartLoadingState />
      ) : error && items.length === 0 ? (
        <CartError message={error} onRetry={refresh} />
      ) : items.length === 0 ? (
        <CartEmptyState signedIn={!sessionPending && Boolean(session?.user)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="space-y-4">
            {(error || cart?.quote.hasChanges) && (
              <div
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
                role="alert"
              >
                {error ? (
                  <>
                    <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
                    <span className="flex-1">{error}</span>
                    <button
                      className="shrink-0 font-bold underline"
                      onClick={clearError}
                      type="button"
                    >
                      Dismiss
                    </button>
                  </>
                ) : (
                  <>
                    <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-[#c2410c]" size={15} />
                    <span className="text-[#9a3412]">
                      Prices or stock changed since you last viewed your cart. Review the highlighted items before checkout.
                    </span>
                  </>
                )}
              </div>
            )}

            <ul aria-label="Cart items" className="space-y-3">
              {items.map((line) => (
                <CartLineItem
                  currency={displayCurrency}
                  disabled={isMutating}
                  key={line.productId}
                  line={line}
                  onChangeQuantity={(productId, quantity) => {
                    setCheckoutNotice(null)
                    void updateQuantity(productId, quantity)
                  }}
                  onRemove={(productId) => {
                    setCheckoutNotice(null)
                    void removeItem(productId)
                  }}
                />
              ))}
            </ul>
          </div>

          <aside className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="text-[15px] font-bold text-[#162b20]">
              Order Summary
            </h2>
            <dl className="mt-5 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-[#4c6053]">
                  Subtotal ({count} {count === 1 ? "item" : "items"})
                </dt>
                <dd className="font-semibold text-[#162b20]">
                  {formatCartMoney(subtotal, displayCurrency) || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-[#4c6053]">Delivery fee</dt>
                <dd className="text-[#7a8b80]">Calculated at checkout</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="font-medium text-[#4c6053]">Tax &amp; discounts</dt>
                <dd className="text-[#7a8b80]">Calculated at checkout</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#e6eee7] pt-3 text-[15px] font-bold text-[#162b20]">
                <dt>Total</dt>
                <dd>{formatCartMoney(total, displayCurrency) || "—"}</dd>
              </div>
            </dl>

            <button
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532d] px-4 py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#1d683b] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              disabled={isMutating || hasUnavailableItems}
              onClick={() => void handleProceedToCheckout()}
              type="button"
            >
              {isMutating ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              Proceed to Checkout
              <ArrowRight aria-hidden="true" size={15} />
            </button>
            {hasUnavailableItems && (
              <p className="mt-2 text-center text-[11px] font-medium text-[#b42318]">
                Remove unavailable items before proceeding.
              </p>
            )}
            {checkoutNotice && (
              <p
                aria-live="polite"
                className="mt-3 rounded-lg bg-[#eef7f0] px-3 py-2 text-[11px] font-medium text-[#14532d]"
                role="status"
              >
                {checkoutNotice}
              </p>
            )}
            <Link
              className="mt-4 block text-center text-[11px] font-semibold text-[#4c6053] hover:text-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              href="/shop"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  )
}
