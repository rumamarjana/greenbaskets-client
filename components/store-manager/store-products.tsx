"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { formatAdminMoney } from "@/lib/admin-data"
import type { StoreProductSummary } from "@/lib/dashboard-api"
import { filterStoreProducts, type StoreProduct } from "@/lib/store-data"

type StoreProductsProps = {
  products: StoreProductSummary[]
}

type DisplayProduct = StoreProduct & { priceText: string }

function toDisplayProduct(product: StoreProductSummary): DisplayProduct {
  return {
    id: product.id,
    name: product.name,
    price: Number(product.price.amount) || 0,
    unit: product.unit,
    stock: product.stock,
    image: product.image ?? "",
    priceText: `${formatAdminMoney(product.price.amount, product.price.currency)}/${product.unit}`,
  }
}

export function StoreProducts({ products }: StoreProductsProps) {
  const { query } = useDashboardSearch()
  const [showAll, setShowAll] = useState(false)

  const entries = products.map(toDisplayProduct)
  const byId = new Map(entries.map((item) => [item.id, item]))
  const matches = filterStoreProducts(entries, query)
    .map((item) => byId.get(item.id))
    .filter((item): item is DisplayProduct => Boolean(item))
  const isSearching = query.trim().length > 0
  const rows = isSearching || showAll ? matches : matches.slice(0, 3)

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#1b3023]">My Store Products</h2>
          <p className="mt-0.5 text-[10px] font-medium text-[#87978c]">
            {products.length.toLocaleString("en-US")} products in your store
          </p>
        </div>
        {!isSearching && matches.length > 3 && (
          <button
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5f7266] transition-colors hover:text-[#14532d]"
            onClick={() => setShowAll((current) => !current)}
            type="button"
          >
            {showAll ? "Show Less" : "View All"}
            <span aria-hidden="true">{showAll ? "←" : "→"}</span>
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <div className="flex min-h-[140px] items-center justify-center text-[12px] text-[#87978c]">
          No products in this store yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[470px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                <th className="pb-2.5 pr-3 font-semibold">Image</th>
                <th className="pb-2.5 pr-3 font-semibold">Product Name</th>
                <th className="pb-2.5 pr-3 font-semibold">Price</th>
                <th className="pb-2.5 pr-3 font-semibold">Stock</th>
                <th className="pb-2.5 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => (
                <tr
                  className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                  key={product.id}
                >
                  <td className="py-2.5 pr-3">
                    {product.image ? (
                      <Image
                        alt={product.name}
                        className="size-9 rounded-lg object-cover"
                        height={36}
                        src={product.image}
                        unoptimized
                        width={36}
                      />
                    ) : (
                      <span className="grid size-9 place-items-center rounded-lg bg-[#eef8f0] text-[12px] font-bold text-[#15803d]">
                        {product.name.charAt(0).toUpperCase() || "?"}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1b3023]">
                    {product.name}
                  </td>
                  <td className="py-2.5 pr-3">{product.priceText}</td>
                  <td className="py-2.5 pr-3">{product.stock}</td>
                  <td className="py-2.5">
                    <Link
                      className="rounded-md bg-[#d8efde] px-2.5 py-1 text-[10px] font-bold text-[#15803d] hover:bg-[#c3e6cb]"
                      href="/dashboard/store-manager/my-store"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    className="py-8 text-center text-[12px] text-[#87978c]"
                    colSpan={5}
                  >
                    No products match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
