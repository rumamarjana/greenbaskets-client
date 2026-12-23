"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Check, LayoutGrid, Search, ShoppingCart } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { useCart } from "@/components/cart/cart-provider"
import {
  fetchActiveCategories,
  type Category,
} from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  fetchShopProducts,
  filterActiveProductsByCategory,
  formatProductAmount,
  resolveProductFallbackSrc,
  type ShopProduct,
} from "@/lib/product-api"

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

function categoryHref(categoryId: string | null, active: boolean): string {
  if (!categoryId || active) {
    return "/shop"
  }
  return `/shop?category=${encodeURIComponent(categoryId)}`
}

function ShopCategoryLink({
  label,
  href,
  active,
  thumbnail,
  reducedMotion,
}: {
  label: string
  href: string
  active: boolean
  thumbnail?: string | null
  reducedMotion: boolean
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] ${
        active
          ? "font-semibold text-[#14532d]"
          : "text-[#4c6053] hover:bg-[#f2f7f2] hover:text-[#162b20]"
      }`}
      href={href}
    >
      {active && (
        <motion.span
          className="absolute inset-0 rounded-lg bg-[#e6f6ea]"
          layoutId="shop-active-category"
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 34 }
          }
        />
      )}
      <span className="relative z-10 flex size-5 shrink-0 items-center justify-center">
        {thumbnail ? (
          <CategoryImage
            alt=""
            className="size-5 rounded-md object-cover"
            height={20}
            imageKey={thumbnail}
            width={20}
          />
        ) : (
          <LayoutGrid aria-hidden="true" className="text-[#14532d]" size={15} />
        )}
      </span>
      <span className="relative z-10 truncate">{label}</span>
    </Link>
  )
}

export function ShopCatalog({
  initialCategoryId,
}: {
  initialCategoryId?: string
}) {
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [addedId, setAddedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedMotion = useReducedMotion() ?? false
  const { addItem } = useCart()
  const selectedCategoryId = initialCategoryId ?? null

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchActiveCategories(), fetchShopProducts()])
      .then(([loadedCategories, loadedProducts]) => {
        if (!cancelled) {
          setCategories(loadedCategories)
          setProducts(loadedProducts)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(errorMessage(cause, "Could not load the shop catalog."))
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
  }, [])

  useEffect(() => {
    return () => {
      if (addedTimer.current) {
        clearTimeout(addedTimer.current)
      }
    }
  }, [])

  function handleAddToCart(product: ShopProduct) {
    addItem(product)
    setAddedId(product.id)
    if (addedTimer.current) {
      clearTimeout(addedTimer.current)
    }
    addedTimer.current = setTimeout(() => setAddedId(null), 1200)
  }

  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId,
  )
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const visibleProducts = filterActiveProductsByCategory(
    products,
    selectedCategoryId,
  ).filter(
    (product) =>
      !normalizedQuery ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.description.toLowerCase().includes(normalizedQuery),
  )

  const enter = reducedMotion
    ? { duration: 0 }
    : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-1 py-2 sm:px-4 sm:py-4">
      <div className="flex flex-col gap-5 lg:flex-row lg:gap-6">
        <motion.aside
          className="w-full shrink-0 lg:w-[216px]"
          initial={reducedMotion ? false : { opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={enter}
        >
          <div className="rounded-2xl border border-[#e6eee7] bg-white p-4 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="mb-3 px-2 text-[13px] font-bold text-[#162b20]">
              Categories
            </h2>
            <nav aria-label="Product categories" className="space-y-1 lg:max-h-[calc(100vh-180px)] lg:overflow-y-auto">
              <ShopCategoryLink
                active={!selectedCategoryId}
                href="/shop"
                label="All Categories"
                reducedMotion={reducedMotion}
              />
              {categories.map((category) => (
                <ShopCategoryLink
                  active={selectedCategoryId === category.id}
                  href={categoryHref(
                    category.id,
                    selectedCategoryId === category.id,
                  )}
                  key={category.id}
                  label={category.name}
                  reducedMotion={reducedMotion}
                  thumbnail={category.imageKey}
                />
              ))}
            </nav>
          </div>
        </motion.aside>

        <div className="min-w-0 flex-1 space-y-4">
          {error && (
            <div
              aria-live="assertive"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
              role="alert"
            >
              {error}
            </div>
          )}

          <motion.form
            className="flex items-center gap-2 rounded-xl border border-[#e6eee7] bg-white p-1.5 pl-4 shadow-[0_4px_18px_rgba(20,83,45,0.04)]"
            initial={reducedMotion ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={enter}
            onSubmit={(event) => event.preventDefault()}
          >
            <Search aria-hidden="true" className="shrink-0 text-[#9aa99f]" size={16} />
            <input
              aria-label="Search products"
              className="h-9 min-w-0 flex-1 bg-transparent text-[12px] text-[#162b20] placeholder:text-[#9aa99f] focus:outline-none"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products..."
              type="search"
              value={searchQuery}
            />
            <motion.button
              aria-label="Search products"
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#14532d] text-white hover:bg-[#1d683b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              type="submit"
              whileHover={reducedMotion ? undefined : { scale: 1.04 }}
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
            >
              <Search aria-hidden="true" size={15} />
            </motion.button>
          </motion.form>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h1 className="text-[16px] font-bold text-[#162b20]">
              {selectedCategory ? `${selectedCategory.name} products` : "All Products"}
            </h1>
            <span className="text-[11px] font-medium text-[#7a8b80]">
              {isLoading
                ? "Loading..."
                : `${visibleProducts.length} ${visibleProducts.length === 1 ? "product" : "products"}`}
            </span>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-[#e6eee7] bg-white py-16 text-center text-[12px] text-[#7a8b80]">
              Loading products...
            </div>
          ) : visibleProducts.length === 0 ? (
            <motion.div
              className="rounded-2xl border border-[#e6eee7] bg-white py-16 text-center text-[12px] text-[#7a8b80]"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {normalizedQuery
                ? `No products match “${searchQuery.trim()}”.`
                : selectedCategoryId
                  ? `No products found in ${selectedCategory?.name ?? "this category"}.`
                  : "No products available yet."}
            </motion.div>
          ) : (
            <motion.div
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              layout
            >
              <AnimatePresence mode="popLayout">
                {visibleProducts.map((product, index) => (
                  <motion.article
                    className="group flex flex-col rounded-2xl border border-[#e6eee7] bg-white p-4 shadow-[0_4px_18px_rgba(20,83,45,0.03)] transition-shadow hover:shadow-[0_12px_28px_rgba(20,83,45,0.09)]"
                    exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                    initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.3, delay: Math.min(index * 0.04, 0.24) }
                    }
                    key={product.id}
                    layout
                    whileHover={reducedMotion ? undefined : { y: -4 }}
                  >
                    <Link
                      className="flex flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                      href={`/products/${encodeURIComponent(product.id)}`}
                    >
                      <div className="relative mb-3 flex aspect-square items-center justify-center rounded-xl bg-[#f7fbf7] p-3">
                        <CategoryImage
                          alt={product.name}
                          className="size-full object-contain transition-transform duration-300 group-hover:scale-105"
                          fallbackSrc={resolveProductFallbackSrc(product.name)}
                          height={220}
                          imageKey={product.imageKey}
                          width={220}
                        />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate text-[13px] font-semibold text-[#162b20]">
                          {product.name}
                        </h3>
                        <span className="shrink-0 text-[13px] font-bold text-[#162b20]">
                          {formatProductAmount(product)}
                        </span>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#2f855a]">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#22c55e]" />
                        In Stock
                      </p>
                    </Link>
                    <motion.button
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] px-3 py-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                      onClick={() => handleAddToCart(product)}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    >
                      {addedId === product.id ? (
                        <>
                          <Check aria-hidden="true" size={13} />
                          Added to Cart
                        </>
                      ) : (
                        <>
                          <ShoppingCart aria-hidden="true" size={13} />
                          Add to Cart
                        </>
                      )}
                    </motion.button>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
