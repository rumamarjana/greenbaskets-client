"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight, Check, ShoppingCart } from "lucide-react"
import Link from "next/link"

import { CategoryImage } from "@/components/category-image"
import {
  formatProductAmount,
  formatProductDiscount,
  resolveProductFallbackSrc,
  type ShopProduct,
} from "@/lib/product-api"

export function ProductCard({
  product,
  isAdded,
  isActionPending = false,
  index = 0,
  onAddToCart,
}: {
  product: ShopProduct
  isAdded: boolean
  isActionPending?: boolean
  index?: number
  onAddToCart: () => void
}) {
  const reducedMotion = useReducedMotion() ?? false
  const isAvailable = product.isAvailable === true
  const discount = formatProductDiscount(product)

  return (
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
          {discount && (
            <span className="absolute top-3 left-3 rounded-md bg-[#e6f6ea] px-2 py-1 text-[10px] font-bold text-[#15803d]">
              {discount}
            </span>
          )}
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 min-h-9 text-[13px] font-semibold text-[#162b20]">
            {product.name}
          </h3>
          <span className="shrink-0 text-[13px] font-bold text-[#162b20]">
            {formatProductAmount(product)}
          </span>
        </div>

        {product.compareAtPrice && discount && (
          <p className="mt-1 text-[11px] text-[#87978c] line-through">
            {formatProductAmount({
              price: product.compareAtPrice,
              currency: product.currency,
            })}
          </p>
        )}

        <div className="mt-2 space-y-1 text-[11px] font-medium text-[#617267]">
          <p className="truncate">
            Store: {product.storeName || "Store details unavailable"}
          </p>
          <p className="truncate">
            Category: {product.categoryName || "Uncategorized"}
          </p>
          <p>Unit: {product.unit || "Not specified"}</p>
        </div>

        <p
          aria-label={`Availability: ${isAvailable ? "In stock" : "Out of stock"}`}
          className={`mt-2 flex items-center gap-1.5 text-[11px] font-semibold ${
            isAvailable ? "text-[#2f855a]" : "text-[#b42318]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${
              isAvailable ? "bg-[#22c55e]" : "bg-[#ef4444]"
            }`}
          />
          {isAvailable ? "In Stock" : "Out of Stock"}
        </p>

        <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#14532d]">
          View Details
          <ArrowUpRight aria-hidden="true" size={13} />
        </span>
      </Link>

      <motion.button
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] px-3 py-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#15803d] disabled:cursor-not-allowed disabled:bg-[#9aa99f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
        disabled={!isAvailable || isActionPending}
        onClick={onAddToCart}
        type="button"
        whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isAdded ? (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5"
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: 4 }}
              key="added"
            >
              <Check aria-hidden="true" size={13} />
              Added to Cart
            </motion.span>
          ) : isAvailable ? (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5"
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: 4 }}
              key="add"
            >
              <ShoppingCart aria-hidden="true" size={13} />
              Add to Cart
            </motion.span>
          ) : (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: 4 }}
              key="unavailable"
            >
              Out of Stock
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.article>
  )
}
