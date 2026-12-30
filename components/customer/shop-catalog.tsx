"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { LayoutGrid, RefreshCw, Search } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { useCart } from "@/components/cart/cart-provider"
import { useCustomerPurchase } from "@/hooks/use-customer-purchase"
import {
  fetchActiveCategories,
  type Category,
} from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  buildPageNumbers,
  fetchShopProductsPage,
  type ShopProduct,
  type ShopProductPagination,
  type ShopProductSort,
} from "@/lib/product-api"
import { SHOP_STORES, type ShopStoreOption } from "@/lib/store-data"
import { ProductCardSkeleton, Skeleton } from "@/components/ui/loading-skeleton"

import { ProductCard } from "./product-card"

const PAGE_SIZE = 12
const PRICE_PATTERN = /^\d+(?:\.\d{1,2})?$/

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
  const [stores] = useState<ShopStoreOption[]>([...SHOP_STORES])
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [pagination, setPagination] = useState<ShopProductPagination | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [storeId, setStoreId] = useState("")
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [availability, setAvailability] = useState<"" | "true" | "false">("")
  const [discounted, setDiscounted] = useState<"" | "true" | "false">("")
  const [sort, setSort] = useState<"" | ShopProductSort>("")
  const [page, setPage] = useState(1)
  const [addedId, setAddedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const productsHeadingRef = useRef<HTMLDivElement | null>(null)
  const previousPage = useRef(1)
  const reducedMotion = useReducedMotion() ?? false
  const { addItem, isMutating } = useCart()
  const { isPending: sessionPending, runPurchase } = useCustomerPurchase()
  const selectedCategoryId = initialCategoryId ?? null

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      fetchActiveCategories(),
      fetchShopProductsPage({ limit: 100 }),
    ]).then(([categoryResult, catalogResult]) => {
      if (cancelled) {
        return
      }
      const loadedCategories =
        categoryResult.status === "fulfilled" ? categoryResult.value : null
      const catalog =
        catalogResult.status === "fulfilled" ? catalogResult.value : null
      if (categoryResult.status === "fulfilled") {
        setCategoryError(null)
      } else {
        setCategoryError(
          errorMessage(
            categoryResult.reason,
            "Could not load product categories.",
          ),
        )
      }
      const productCategoryIds = new Set(
        (catalog?.data ?? [])
          .map((product) => product.categoryId?.toLowerCase())
          .filter((id): id is string => Boolean(id)),
      )
      setCategories(
        loadedCategories && productCategoryIds.size > 0
          ? loadedCategories.filter((category) =>
              productCategoryIds.has(category.id.toLowerCase()),
            )
          : (loadedCategories ?? []),
      )
      setIsLoadingCategories(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const trimmedMinPrice = minPrice.trim()
  const trimmedMaxPrice = maxPrice.trim()
  const priceError =
    (trimmedMinPrice && !PRICE_PATTERN.test(trimmedMinPrice)) ||
    (trimmedMaxPrice && !PRICE_PATTERN.test(trimmedMaxPrice))
      ? "Enter valid prices with up to 2 decimals."
      : trimmedMinPrice &&
          trimmedMaxPrice &&
          Number(trimmedMinPrice) > Number(trimmedMaxPrice)
        ? "Minimum price must not exceed maximum price."
        : null

  useEffect(() => {
    if (priceError) {
      return
    }
    let cancelled = false
    async function load() {
      setIsLoading(true)
      setError(null)
      try {
        const result = await fetchShopProductsPage({
          q: debouncedQuery || undefined,
          categoryId: selectedCategoryId ?? undefined,
          storeId: storeId || undefined,
          minPrice: trimmedMinPrice || undefined,
          maxPrice: trimmedMaxPrice || undefined,
          available: availability === "" ? undefined : availability === "true",
          discounted: discounted === "" ? undefined : discounted === "true",
          sort: sort || undefined,
          page,
          limit: PAGE_SIZE,
        })
        if (!cancelled) {
          setProducts(result.data)
          setPagination(result.pagination)
        }
      } catch (cause: unknown) {
        if (!cancelled) {
          setError(errorMessage(cause, "Could not load the shop catalog."))
          setProducts([])
          setPagination(null)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [
    debouncedQuery,
    selectedCategoryId,
    storeId,
    trimmedMinPrice,
    trimmedMaxPrice,
    availability,
    discounted,
    sort,
    page,
    priceError,
    retryToken,
  ])

  useEffect(() => {
    if (previousPage.current !== page) {
      previousPage.current = page
      productsHeadingRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    }
  }, [page])

  useEffect(() => {
    return () => {
      if (addedTimer.current) {
        clearTimeout(addedTimer.current)
      }
    }
  }, [])

  function resetFilters() {
    setSearchQuery("")
    setDebouncedQuery("")
    setStoreId("")
    setMinPrice("")
    setMaxPrice("")
    setAvailability("")
    setDiscounted("")
    setSort("")
    setPage(1)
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

  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId,
  )
  const hasFilters = Boolean(
    debouncedQuery ||
      selectedCategoryId ||
      storeId ||
      minPrice.trim() ||
      maxPrice.trim() ||
      availability ||
      discounted ||
      sort,
  )

  const enter = reducedMotion
    ? { duration: 0 }
    : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const }

  return (
    <div className="mx-auto w-full max-w-330 px-1 py-2 sm:px-4 sm:py-4">
      <div className="flex flex-col gap-5 lg:flex-row lg:gap-6">
        <motion.aside
          className="w-full shrink-0 lg:w-54"
          initial={reducedMotion ? false : { opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={enter}
        >
          <div className="rounded-2xl border border-[#e6eee7] bg-white p-4 shadow-[0_6px_24px_rgba(20,83,45,0.04)] lg:sticky lg:top-6">
            <h2 className="mb-3 px-2 text-[13px] font-bold text-[#162b20]">
              Categories
            </h2>
            <nav aria-label="Product categories" className="space-y-1 lg:max-h-[calc(100vh-180px)] lg:overflow-y-auto">
              {isLoadingCategories && (
                <div
                  aria-busy="true"
                  aria-label="Loading categories"
                  className="space-y-2 px-2 py-2"
                  role="status"
                >
                  <Skeleton className="h-7 w-full" />
                  <Skeleton className="h-7 w-4/5" />
                  <Skeleton className="h-7 w-3/4" />
                </div>
              )}
              {categoryError && (
                <p
                  aria-live="polite"
                  className="px-2 py-2 text-[11px] leading-relaxed text-[#9a3412]"
                  role="status"
                >
                  Categories could not be loaded: {categoryError}
                </p>
              )}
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
          {priceError && (
            <div
              aria-live="assertive"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
              role="alert"
            >
              {priceError}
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

          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[#e6eee7] bg-white p-3 shadow-[0_4px_18px_rgba(20,83,45,0.04)]">
            <label className="min-w-[120px] flex-1">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Store</span>
              <select
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                onChange={(event) => {
                  setStoreId(event.target.value)
                  setPage(1)
                }}
                value={storeId}
              >
                <option value="">All Stores</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="w-24">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Min price</span>
              <input
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                inputMode="decimal"
                min="0"
                onChange={(event) => {
                  setMinPrice(event.target.value)
                  setPage(1)
                }}
                placeholder="0.00"
                type="number"
                value={minPrice}
              />
            </label>
            <label className="w-24">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Max price</span>
              <input
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                inputMode="decimal"
                min="0"
                onChange={(event) => {
                  setMaxPrice(event.target.value)
                  setPage(1)
                }}
                placeholder="Any"
                type="number"
                value={maxPrice}
              />
            </label>
            <label className="min-w-[120px] flex-1">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Availability</span>
              <select
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                onChange={(event) => {
                  setAvailability(event.target.value as "" | "true" | "false")
                  setPage(1)
                }}
                value={availability}
              >
                <option value="">All items</option>
                <option value="true">In stock</option>
                <option value="false">Out of stock</option>
              </select>
            </label>
            <label className="min-w-[120px] flex-1">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Discount</span>
              <select
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                onChange={(event) => {
                  setDiscounted(event.target.value as "" | "true" | "false")
                  setPage(1)
                }}
                value={discounted}
              >
                <option value="">All items</option>
                <option value="true">On discount</option>
                <option value="false">No discount</option>
              </select>
            </label>
            <label className="min-w-[140px] flex-1">
              <span className="mb-1 block text-[10px] font-semibold text-[#617267]">Sort by</span>
              <select
                className="h-9 w-full rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
                onChange={(event) => {
                  setSort(event.target.value as "" | ShopProductSort)
                  setPage(1)
                }}
                value={sort}
              >
                <option value="">Newest first</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </label>
            {hasFilters && (
              <button
                className="h-9 rounded-lg border border-[#d8ebdc] bg-[#eef8ef] px-3 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#dff1e2]"
                onClick={resetFilters}
                type="button"
              >
                Clear
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 px-1"
            ref={productsHeadingRef}
          >
            <h1 className="text-[16px] font-bold text-[#162b20]">
              {selectedCategory ? `${selectedCategory.name} products` : "All Products"}
            </h1>
            <span className="text-[11px] font-medium text-[#7a8b80]">
              {isLoading
                ? "Loading..."
                : `${pagination?.totalItems ?? products.length} ${(pagination?.totalItems ?? products.length) === 1 ? "product" : "products"}`}
            </span>
          </div>

          {isLoading ? (
            <div
              aria-busy="true"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              role="status"
            >
              <span className="sr-only">Loading products...</span>
              {Array.from({ length: 6 }, (_, index) => (
                <ProductCardSkeleton index={index} key={index} />
              ))}
            </div>
          ) : error ? (
            <div
              aria-live="assertive"
              className="flex flex-col items-center gap-3 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-5 py-12 text-center"
              role="alert"
            >
              <p className="text-[13px] font-semibold text-[#b42318]">
                Could not load products
              </p>
              <p className="max-w-lg text-[12px] text-[#912018]">{error}</p>
              <button
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] hover:bg-[#fff5f5]"
                onClick={() => {
                  setError(null)
                  setIsLoading(true)
                  setRetryToken((token) => token + 1)
                }}
                type="button"
              >
                <RefreshCw aria-hidden="true" size={14} />
                Try again
              </button>
            </div>
          ) : products.length === 0 ? (
            <motion.div
              className="rounded-2xl border border-[#e6eee7] bg-white py-16 text-center text-[12px] text-[#7a8b80]"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {hasFilters
                ? "No products match your filters."
                : "No products available yet."}
            </motion.div>
          ) : (
            <>
              <motion.div
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                layout
              >
                <AnimatePresence mode="popLayout">
                  {products.map((product, index) => (
                    <ProductCard
                      isAdded={addedId === product.id}
                      isActionPending={sessionPending || isMutating}
                      key={product.id}
                      index={index}
                      onAddToCart={() => handleAddToCart(product)}
                      product={product}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          )}

          {pagination && pagination.totalPages > 1 && (
            <nav
              aria-label="Product pages"
              className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 text-[12px] text-[#617267]"
            >
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  className="rounded-lg border border-[#d8ebdc] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef] disabled:opacity-50"
                  disabled={isLoading || !pagination.hasPrevious}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  type="button"
                >
                  Previous
                </button>
                {buildPageNumbers(pagination.page, pagination.totalPages).map(
                  (item, index) =>
                    item === "ellipsis" ? (
                      <span className="px-1" key={`ellipsis-${index}`}>
                        …
                      </span>
                    ) : (
                      <button
                        aria-current={item === pagination.page ? "page" : undefined}
                        className={`size-8 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                          item === pagination.page
                            ? "border-[#14532d] bg-[#14532d] text-white"
                            : "border-[#d8ebdc] bg-white text-[#14532d] hover:bg-[#eef8ef]"
                        }`}
                        disabled={isLoading}
                        key={item}
                        onClick={() => setPage(item)}
                        type="button"
                      >
                        {item}
                      </button>
                    ),
                )}
                <button
                  className="rounded-lg border border-[#d8ebdc] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef] disabled:opacity-50"
                  disabled={isLoading || !pagination.hasNext}
                  onClick={() => setPage((current) => current + 1)}
                  type="button"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
