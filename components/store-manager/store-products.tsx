"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import {
  filterStoreProducts,
  STORE_PRODUCTS,
  type StoreProduct,
} from "@/lib/store-data"
import { formatCurrency } from "@/lib/admin-data"

export function StoreProducts() {
  const { query } = useDashboardSearch()
  const [products, setProducts] = useState<StoreProduct[]>(STORE_PRODUCTS)
  const [showAll, setShowAll] = useState(false)

  const matches = filterStoreProducts(products, query)
  const isSearching = query.trim().length > 0
  const rows = isSearching || showAll ? matches : matches.slice(0, 3)

  function handleDelete(productId: string) {
    setProducts((current) => current.filter((product) => product.id !== productId))
  }

  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold text-[#1b3023]">My Store Products</h2>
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
                  <Image
                    alt={product.name}
                    className="size-9 rounded-lg object-cover"
                    height={36}
                    src={product.image}
                    unoptimized
                    width={36}
                  />
                </td>
                <td className="py-2.5 pr-3 font-semibold text-[#1b3023]">
                  {product.name}
                </td>
                <td className="py-2.5 pr-3">
                  {formatCurrency(product.price)}/{product.unit}
                </td>
                <td className="py-2.5 pr-3">{product.stock}</td>
                <td className="py-2.5">
                  <div className="flex items-center gap-1.5">
                    <Link
                      className="rounded-md bg-[#d8efde] px-2.5 py-1 text-[10px] font-bold text-[#15803d] hover:bg-[#c3e6cb]"
                      href="/dashboard/store-manager/my-store"
                    >
                      Edit
                    </Link>
                    <button
                      className="rounded-md bg-[#fee2e2] px-2.5 py-1 text-[10px] font-bold text-[#dc2626] hover:bg-[#fecaca]"
                      onClick={() => handleDelete(product.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  className="py-8 text-center text-[12px] text-[#87978c]"
                  colSpan={5}
                >
                  {query
                    ? `No products match “${query}”.`
                    : "No products left in this preview."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
