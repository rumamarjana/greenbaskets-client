"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, Check, Heart, Minus, Plus, ShoppingCart, Star } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { CategoryImage } from "@/components/category-image"
import { useCart } from "@/components/cart/cart-provider"
import {
  fetchActiveCategories,
  type Category,
} from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  fetchShopProductById,
  formatProductAmount,
  formatProductDiscount,
  resolveProductFallbackSrc,
  type ShopProduct,
} from "@/lib/product-api"

type DetailsTab = "description" | "reviews" | "shipping"

const TABS: { id: DetailsTab; label: string }[] = [
  { id: "description", label: "Description" },
  { id: "reviews", label: "Reviews" },
  { id: "shipping", label: "Shipping" },
]

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function ProductDetails({ productId }: { productId: string }) {
  const [product, setProduct] = useState<ShopProduct | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isFavorite, setIsFavorite] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailsTab>("description")
  const [feedback, setFeedback] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const reducedMotion = useReducedMotion() ?? false
  const { addItem } = useCart()

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchShopProductById(productId), fetchActiveCategories()])
      .then(([loadedProduct, loadedCategories]) => {
        if (!cancelled) {
          setProduct(loadedProduct)
          setCategories(loadedCategories)
          setActiveImage(0)
          setQuantity(1)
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

  function handleAddToCart() {
    if (!product) {
      return
    }
    addItem(product, quantity)
    setFeedback(`Added ${quantity} × ${product.name} to cart`)
  }

  function handleBuyNow() {
    if (!product) {
      return
    }
    addItem(product, quantity)
    setFeedback("Added to cart — checkout is coming soon.")
  }

  return (
    <div className="mx-auto w-full max-w-[1160px] px-1 py-3 sm:px-4 sm:py-5">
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

      {error && (
        <div
          aria-live="assertive"
          className="mb-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
          role="alert"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          aria-live="polite"
          className="mb-4 rounded-xl border border-[#ccebd3] bg-[#eef8f0] px-4 py-2.5 text-[12px] font-semibold text-[#15803d]"
        >
          {feedback}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-[#e6eee7] bg-white py-20 text-center text-[12px] text-[#7a8b80]">
          Loading product details...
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

                <div className="flex h-[290px] w-full max-w-[320px] items-center justify-center overflow-hidden rounded-2xl bg-[#fafcf9] p-4 sm:h-[350px] sm:max-w-[360px] sm:p-6">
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
                  <p className="mt-4 max-w-[440px] text-[13px] leading-relaxed text-[#4c6053]">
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
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#16a34a] px-5 text-[12px] font-bold text-white transition-colors hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                    onClick={handleAddToCart}
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  >
                    <ShoppingCart aria-hidden="true" size={14} />
                    Add to Cart
                  </motion.button>
                </div>

                <motion.button
                  className="mt-3 h-10 w-full max-w-[300px] rounded-lg border border-[#dfe8df] bg-white text-[12px] font-bold text-[#162b20] transition-colors hover:bg-[#f2f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                  onClick={handleBuyNow}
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
            <div className="min-h-[120px] p-5 sm:p-8">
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
