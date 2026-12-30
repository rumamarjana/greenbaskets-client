"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { AnimatePresence } from "framer-motion"
import { useEffect, useRef, useState } from "react"

import { useCart } from "@/components/cart/cart-provider"
import { useCustomerPurchase } from "@/hooks/use-customer-purchase"
import { DashboardApiError } from "@/lib/dashboard-api"
import { fetchShopProducts, type ShopProduct } from "@/lib/product-api"

import { ProductCard } from "./product-card"

const FEATURED_PRODUCT_COUNT = 4

function getErrorMessage(cause: unknown): string {
  return cause instanceof DashboardApiError
    ? cause.message
    : "Could not load featured products."
}

export function FeaturedProducts() {
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const [addedId, setAddedId] = useState<string | null>(null)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { addItem, isMutating } = useCart()
  const { isPending: sessionPending, runPurchase } = useCustomerPurchase()

  useEffect(() => {
    let cancelled = false
    fetchShopProducts()
      .then((loadedProducts) => {
        if (!cancelled) {
          setProducts(loadedProducts.slice(0, FEATURED_PRODUCT_COUNT))
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(getErrorMessage(cause))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [retryToken])

  useEffect(
    () => () => {
      if (addedTimer.current) {
        clearTimeout(addedTimer.current)
      }
    },
    [],
  )

  function retry() {
    setError(null)
    setIsLoading(true)
    setRetryToken((token) => token + 1)
  }

  async function handleAddToCart(product: ShopProduct) {
    const added = await runPurchase(
      product.id,
      "add-to-cart",
      1,
      () => addItem(product),
    )
    if (!added) {
      return
    }
    setAddedId(product.id)
    if (addedTimer.current) {
      clearTimeout(addedTimer.current)
    }
    addedTimer.current = setTimeout(() => setAddedId(null), 1200)
  }

  return (
    <section
      aria-labelledby="featured-products-title"
      className="mx-auto w-full max-w-300 px-6 py-12 sm:px-8 sm:py-16"
      id="featured-products"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="section-kicker">FRESH FROM LOCAL STORES</span>
          <h2
            className="mt-1 text-[24px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]"
            id="featured-products-title"
          >
            Featured Products
          </h2>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14532d] hover:underline"
          href="/shop"
        >
          View all products
          <ArrowRight aria-hidden="true" size={15} />
        </Link>
      </div>

      {error && (
        <div
          aria-live="assertive"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
          role="alert"
        >
          <span>{error}</span>
          <button
            className="font-bold underline"
            onClick={retry}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {isLoading ? (
        <div
          aria-busy="true"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          role="status"
        >
          <span className="sr-only">Loading featured products...</span>
          {Array.from({ length: FEATURED_PRODUCT_COUNT }, (_, index) => (
            <div
              aria-hidden="true"
              className="animate-pulse rounded-2xl border border-[#e6eee7] bg-white p-4"
              key={index}
            >
              <div className="aspect-square rounded-xl bg-[#eef4ef]" />
              <div className="mt-4 h-4 w-3/4 rounded bg-[#eef4ef]" />
              <div className="mt-3 h-3 w-1/2 rounded bg-[#eef4ef]" />
              <div className="mt-4 h-10 rounded-lg bg-[#eef4ef]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        !error && (
          <p className="rounded-2xl border border-[#e6eee7] bg-white px-5 py-12 text-center text-[12px] text-[#7a8b80]">
            No featured products are available right now.
          </p>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {products.map((product, index) => (
              <ProductCard
                isAdded={addedId === product.id}
                isActionPending={sessionPending || isMutating}
                index={index}
                key={product.id}
                onAddToCart={() => handleAddToCart(product)}
                product={product}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
