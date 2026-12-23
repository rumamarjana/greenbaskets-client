"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useEffect, useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { fetchActiveCategories } from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  fetchShopProducts,
  formatProductPrice,
  type ShopProduct,
} from "@/lib/product-api"

export function ProductDetails({ productId }: { productId: string }) {
  const [product, setProduct] = useState<ShopProduct | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchShopProducts(), fetchActiveCategories()])
      .then(([products, categories]) => {
        if (!cancelled) {
          const match = products.find((item) => item.id === productId) ?? null
          setProduct(match)
          setCategoryName(
            match
              ? categories.find((category) => category.id === match.categoryId)
                  ?.name ?? null
              : null,
          )
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof DashboardApiError
              ? cause.message
              : "Could not load the product details.",
          )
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
  }, [productId])

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Product Details
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Fresh picks from your GreenBasket market.
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe8df] bg-white px-3 py-2 text-[11px] font-semibold text-[#14532d] hover:bg-[#f2f7f2]"
          href="/shop"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          Back to Shop
        </Link>
      </div>

      {error && (
        <div
          aria-live="assertive"
          className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
          role="alert"
        >
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)] sm:p-7">
        {isLoading ? (
          <p className="py-12 text-center text-[12px] text-[#7a8b80]">
            Loading product...
          </p>
        ) : !product ? (
          <div className="py-12 text-center">
            <p className="text-[12px] text-[#7a8b80]">
              This product is not available.
            </p>
            <Link
              className="mt-3 inline-block text-[12px] font-semibold text-[#14532d] underline"
              href="/shop"
            >
              Browse all products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
            <div className="flex justify-center rounded-xl bg-[#f2f7f2] p-4">
              <CategoryImage
                alt={product.name}
                className="aspect-square w-full max-w-[360px] rounded-lg object-cover"
                height={360}
                imageKey={product.imageKey}
                width={360}
              />
            </div>
            <div className="space-y-4">
              {categoryName && product.categoryId && (
                <Link
                  className="inline-block text-[11px] font-semibold text-[#14532d] underline"
                  href={`/shop?category=${encodeURIComponent(product.categoryId)}`}
                >
                  {categoryName}
                </Link>
              )}
              <h2 className="text-[22px] font-bold tracking-tight text-[#1b3023] sm:text-[26px]">
                {product.name}
              </h2>
              <p className="text-[15px] font-semibold text-[#15803d]">
                {formatProductPrice(product)}
              </p>
              {product.description && (
                <p className="text-[12px] leading-relaxed text-[#4c6053]">
                  {product.description}
                </p>
              )}
              <Link
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-4 py-2.5 text-[11px] font-bold text-white hover:bg-[#1d683b]"
                href={
                  product.categoryId
                    ? `/shop?category=${encodeURIComponent(product.categoryId)}`
                    : "/shop"
                }
              >
                <ArrowLeft aria-hidden="true" size={14} />
                More in this category
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
