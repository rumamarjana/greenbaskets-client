"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShoppingCart,
  Star,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { useCart } from "@/components/cart/cart-provider"
import { ProductDetailsSkeleton } from "@/components/ui/loading-skeleton"
import { useCustomerPurchase } from "@/hooks/use-customer-purchase"
import {
  fetchActiveCategories,
  type Category,
} from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  getCanonicalDashboard,
  isCustomerRole,
  normalizeRole,
} from "@/lib/dashboard-roles"
import {
  fetchShopProductById,
  formatProductAmount,
  formatProductDiscount,
  resolveProductFallbackSrc,
  type ShopProduct,
} from "@/lib/product-api"
import {
  buildProductHref,
  buildPurchaseSignInHref,
  type PurchaseIntent,
} from "@/lib/purchase-intent"

type DetailsTab = "description" | "reviews" | "shipping"

const TABS: { id: DetailsTab; label: string }[] = [
  { id: "description", label: "Description" },
  { id: "reviews", label: "Reviews" },
  { id: "shipping", label: "Shipping" },
]

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function ProductDetails({
  productId,
  pendingPurchase,
}: {
  productId: string
  pendingPurchase?: PurchaseIntent | null
}) {
  const router = useRouter()
  const [product, setProduct] = useState<ShopProduct | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(pendingPurchase?.quantity ?? 1)
  const [isFavorite, setIsFavorite] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailsTab>("description")
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const reducedMotion = useReducedMotion() ?? false
  const { addItem, isMutating } = useCart()
  const {
    isPending: sessionPending,
    runPurchase,
    session,
  } = useCustomerPurchase()
  const handledPurchaseRef = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      fetchShopProductById(productId),
      fetchActiveCategories(),
    ])
      .then(([productResult, categoryResult]) => {
        if (cancelled) return
        if (productResult.status === "fulfilled") {
          setProduct(productResult.value)
          setActiveImage(0)
        } else {
          setError(
            productResult.reason instanceof DashboardApiError
              ? productResult.reason.message
              : "Could not load the product details.",
          )
        }
        if (categoryResult.status === "fulfilled") {
          setCategories(categoryResult.value)
          setCategoryError(null)
        } else if (productResult.status === "fulfilled") {
          setCategoryError(
            categoryResult.reason instanceof DashboardApiError
              ? categoryResult.reason.message
              : "Could not load product categories.",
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
  }, [productId, retryToken])

  const pendingAction = pendingPurchase?.action ?? null
  const pendingQuantity = pendingPurchase?.quantity ?? null

  useEffect(() => {
    if (
      !pendingAction ||
      pendingQuantity === null ||
      isLoading ||
      !product ||
      sessionPending
    ) {
      return
    }

    const intent: PurchaseIntent = {
      productId,
      action: pendingAction,
      quantity: pendingQuantity,
    }
    const intentKey = `${intent.productId}:${intent.action}:${intent.quantity}`
    if (handledPurchaseRef.current === intentKey) {
      return
    }
    handledPurchaseRef.current = intentKey

    if (!session?.user) {
      router.replace(buildPurchaseSignInHref(intent))
      return
    }
    if (!isCustomerRole(session.user.role)) {
      const role = normalizeRole(session.user.role)
      router.replace(role ? getCanonicalDashboard(role) : "/")
      return
    }

    router.replace(buildProductHref(productId), { scroll: false })
    void addItem(product, intent.quantity).then((added) => {
      if (added) {
        if (intent.action === "buy-now") {
          router.push("/cart")
          return
        }
      }
    })
  }, [
    addItem,
    isLoading,
    pendingAction,
    pendingQuantity,
    product,
    productId,
    router,
    session,
    sessionPending,
  ])

  const enter = reducedMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const }

  const category = categories.find(
    (item) => item.id === product?.categoryId,
  )
  const gallery = product?.imageKeys.length ? product.imageKeys : [product?.imageKey ?? null]
  const currentImage = gallery[activeImage] ?? gallery[0] ?? null
  const fallbackSrc = product ? resolveProductFallbackSrc(product.name) : undefined
  const discount = product ? formatProductDiscount(product) : null
  const features = product?.tags.map(capitalize) ?? []

  async function handlePurchase(action: "add-to-cart" | "buy-now") {
    if (!product) {
      return
    }
    const added = await runPurchase(
      product.id,
      action,
      quantity,
      () => addItem(product, quantity),
    )
    if (added) {
      if (action === "buy-now") {
        router.push("/cart")
        return
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-290 px-1 py-3 sm:px-4 sm:py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium text-[#7a8b80]">
          <Link className="hover:text-[#14532d]" href="/shop">
            Shop
          </Link>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                className="hover:text-[#14532d]"
                href={`/shop?category=${encodeURIComponent(category.id)}`}
              >
                {category.name}
              </Link>
            </>
          )}
          {product && (
            <>
              <span aria-hidden="true">/</span>
              <span className="truncate text-[#162b20]">{product.name}</span>
            </>
          )}
        </nav>
        <Link
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#14532d] hover:underline"
          href={category ? `/shop?category=${encodeURIComponent(category.id)}` : "/shop"}
        >
          <ArrowLeft aria-hidden="true" size={13} />
          Back to Shop
        </Link>
      </div>

      {categoryError && product && (
        <div
          aria-live="polite"
          className="mb-4 rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-4 py-2.5 text-[12px] font-medium text-[#9a3412]"
          role="status"
        >
          Product categories are temporarily unavailable: {categoryError}
        </div>
      )}

      {isLoading ? (
        <ProductDetailsSkeleton />
      ) : error ? (
        <div
          aria-live="assertive"
          className="flex flex-col items-center gap-3 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-5 py-12 text-center"
          role="alert"
        >
          <p className="text-[13px] font-semibold text-[#b42318]">
            We couldn&apos;t load this product
          </p>
          <p className="max-w-lg text-[12px] text-[#912018]">{error}</p>
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-4 py-2 text-[12px] font-semibold text-[#b42318] hover:bg-[#fff5f5]"
            onClick={() => {
              setIsLoading(true)
              setError(null)
              setRetryToken((token) => token + 1)
            }}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} />
            Try again
          </button>
        </div>
      ) : !product ? (
        <div className="rounded-2xl border border-[#e6eee7] bg-white py-20 text-center">
          <p className="text-[12px] text-[#7a8b80]">This product is not available.</p>
          <Link
            className="mt-3 inline-block text-[12px] font-semibold text-[#14532d] underline"
            href="/shop"
          >
            Browse all products
          </Link>
        </div>
      ) : (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={enter}
          className="space-y-5"
        >
          <section className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_28px_rgba(20,83,45,0.04)] sm:p-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8 lg:gap-12">
              <div className="flex items-start gap-3">
                <div className="flex flex-col gap-2.5">
                  {gallery.map((image, index) => (
                    <button
                      aria-label={`View image ${index + 1} of ${product.name}`}
                      aria-pressed={activeImage === index}
                      className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-[#e6eee7] bg-[#fafcf9] p-1"
                      key={`${image ?? "fallback"}-${index}`}
                      onClick={() => setActiveImage(index)}
                      type="button"
                    >
                      {activeImage === index && (
                        <motion.span
                          className="absolute inset-0 rounded-xl ring-2 ring-[#16a34a]"
                          layoutId="product-thumb-active"
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 450, damping: 34 }
                          }
                        />
                      )}
                      <CategoryImage
                        alt=""
                        className="size-full object-contain"
                        fallbackSrc={fallbackSrc}
                        height={48}
                        imageKey={image}
                        width={48}
                      />
                    </button>
                  ))}
                  <motion.button
                    aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                    aria-pressed={isFavorite}
                    className={`mt-1 grid size-10 shrink-0 place-items-center rounded-xl border transition-colors ${
                      isFavorite
                        ? "border-[#fecaca] bg-[#fef2f2] text-[#dc2626]"
                        : "border-[#e6eee7] text-[#87978c] hover:text-[#dc2626]"
                    }`}
                    onClick={() => setIsFavorite((current) => !current)}
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                  >
                    <Heart aria-hidden="true" fill={isFavorite ? "currentColor" : "none"} size={16} />
                  </motion.button>
                </div>

                <div className="flex h-290 w-full max-w-[320px] items-center justify-center overflow-hidden rounded-2xl bg-[#fafcf9] p-4 sm:h-87.5 sm:max-w-90 sm:p-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      className="flex size-full items-center justify-center"
                      exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={reducedMotion ? { duration: 0 } : { duration: 0.22 }}
                      key={currentImage ?? "fallback"}
                    >
                      <CategoryImage
                        alt={product.name}
                        className="size-full object-contain"
                        fallbackSrc={fallbackSrc}
                        height={320}
                        imageKey={currentImage}
                        width={320}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-col">
                <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-[#162b20] sm:text-[30px]">
                  {product.name}
                </h1>

                {/* Display-only rating: no reviews API exists yet. */}
                <div className="mt-2 flex items-center gap-1.5">
                  <span aria-hidden="true" className="flex items-center gap-0.5 text-[#f59e0b]">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} size={13} fill="currentColor" strokeWidth={0} />
                    ))}
                  </span>
                  <span className="text-[11px] font-medium text-[#7a8b80]">
                    4.9 (1.2k reviews)
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <span className="text-[28px] leading-none font-extrabold text-[#162b20]">
                    {formatProductAmount(product)}
                  </span>
                  {product.compareAtPrice && (
                    <span className="text-[14px] text-[#9aa99f] line-through">
                      {formatProductAmount({
                        price: product.compareAtPrice,
                        currency: product.currency,
                      })}
                    </span>
                  )}
                  {discount && (
                    <span className="rounded-md bg-[#e6f6ea] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
                      {discount}
                    </span>
                  )}
                </div>

                {product.description && (
                  <p className="mt-4 max-w-110 text-[13px] leading-relaxed text-[#4c6053]">
                    {product.description}
                  </p>
                )}

                {features.length > 0 && (
                  <ul className="mt-4 space-y-1.5">
                    {features.map((feature) => (
                      <li
                        className="flex items-center gap-2 text-[12px] font-medium text-[#33473b]"
                        key={feature}
                      >
                        <Check aria-hidden="true" className="text-[#16a34a]" size={14} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="flex h-10 items-center rounded-lg border border-[#dfe8df] bg-white">
                    <motion.button
                      aria-label="Decrease quantity"
                      className="grid size-9 place-items-center text-[#33473b] hover:text-[#14532d] disabled:opacity-40"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                    >
                      <Minus aria-hidden="true" size={13} />
                    </motion.button>
                    <span aria-live="polite" className="min-w-8 text-center text-[12px] font-bold text-[#162b20]">
                      {quantity}
                    </span>
                    <motion.button
                      aria-label="Increase quantity"
                      className="grid size-9 place-items-center text-[#33473b] hover:text-[#14532d]"
                      onClick={() => setQuantity((current) => Math.min(99, current + 1))}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                    >
                      <Plus aria-hidden="true" size={13} />
                    </motion.button>
                  </div>
                  <motion.button
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#16a34a] px-5 text-[12px] font-bold text-white transition-colors hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] disabled:cursor-wait disabled:opacity-60"
                    disabled={sessionPending || isMutating}
                    onClick={() => void handlePurchase("add-to-cart")}
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  >
                    <ShoppingCart aria-hidden="true" size={14} />
                    Add to Cart
                  </motion.button>
                </div>

                <motion.button
                  className="mt-3 h-10 w-full max-w-75 rounded-lg border border-[#dfe8df] bg-white text-[12px] font-bold text-[#162b20] transition-colors hover:bg-[#f2f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] disabled:cursor-wait disabled:opacity-60"
                  disabled={sessionPending || isMutating}
                  onClick={() => void handlePurchase("buy-now")}
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                >
                  Buy Now
                </motion.button>

                <div className="mt-5 text-[11px] text-[#7a8b80]">
                  <p>
                    Store: <span className="font-semibold text-[#33473b]">Fresh Mart</span>
                  </p>
                  <p className="mt-0.5">Fresh from the neighborhood</p>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#e6eee7] bg-white shadow-[0_6px_28px_rgba(20,83,45,0.03)]">
            <div aria-label="Product information tabs" className="flex border-b border-[#edf1ed] px-4 sm:px-8" role="tablist">
              {TABS.map((tab) => {
                const active = activeTab === tab.id
                return (
                  <button
                    aria-selected={active}
                    className={`relative px-5 py-3.5 text-[12px] font-semibold transition-colors ${
                      active ? "text-[#14532d]" : "text-[#7a8b80] hover:text-[#162b20]"
                    }`}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#16a34a]"
                        layoutId="product-details-tab"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 420, damping: 34 }
                        }
                      />
                    )}
                  </button>
                )
              })}
            </div>
            <div className="min-h-30 p-5 sm:p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
                  key={activeTab}
                >
                  {activeTab === "description" && (
                    <div className="space-y-2 text-[12px] leading-relaxed text-[#4c6053]">
                      <p>{product.description || "Fresh groceries picked for your basket."}</p>
                      {category && (
                        <p>
                          Category:{" "}
                          <Link
                            className="font-semibold text-[#14532d] underline"
                            href={`/shop?category=${encodeURIComponent(category.id)}`}
                          >
                            {category.name}
                          </Link>
                        </p>
                      )}
                    </div>
                  )}
                  {activeTab === "reviews" && (
                    <p className="text-[12px] text-[#7a8b80]">
                      Customer reviews are coming soon.
                    </p>
                  )}
                  {activeTab === "shipping" && (
                    <p className="text-[12px] text-[#4c6053]">
                      Same-day delivery from your neighborhood market. Orders are packed fresh and
                      brought right to your door.
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  )
}
