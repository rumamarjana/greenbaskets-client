"use client"

import { Pencil, Store, Trash2, X } from "lucide-react"
import { useEffect, useMemo, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CategoryImage } from "@/components/category-image"
import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { fetchActiveCategories, type Category } from "@/lib/category-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  deleteManagedProduct,
  fetchManagedProducts,
  formatProductDiscount,
  formatProductPrice,
  resolveProductFallbackSrc,
  updateManagedProduct,
  type ManagedProduct,
  type ManagedProductUpdate,
} from "@/lib/product-api"

type ProductForm = {
  name: string
  categoryId: string
  description: string
  imageKey: string
  price: string
  compareAtPrice: string
}

const EMPTY_FORM: ProductForm = {
  name: "",
  categoryId: "",
  description: "",
  imageKey: "",
  price: "",
  compareAtPrice: "",
}

function toProductForm(product: ManagedProduct): ProductForm {
  return {
    name: product.name,
    categoryId: product.categoryId ?? "",
    description: product.description,
    imageKey: product.imageKey ?? "",
    price: product.price,
    compareAtPrice: product.compareAtPrice,
  }
}

function getErrorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

export function MyStoreProducts() {
  const { query } = useDashboardSearch()
  const [products, setProducts] = useState<ManagedProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [refreshToken, setRefreshToken] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [editing, setEditing] = useState<ManagedProduct | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchManagedProducts(), fetchActiveCategories()])
      .then(([nextProducts, nextCategories]) => {
        if (!cancelled) {
          setProducts(nextProducts)
          setCategories(nextCategories)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoadError(getErrorMessage(cause, "Could not load your store products."))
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
  }, [refreshToken])

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  )
  const normalizedQuery = query.trim().toLowerCase()
  const visibleProducts = products.filter((product) => {
    if (!normalizedQuery) {
      return true
    }
    return `${product.name} ${categoryNames.get(product.categoryId ?? "") ?? ""}`
      .toLowerCase()
      .includes(normalizedQuery)
  })

  function reload() {
    setError(null)
    setLoadError(null)
    setIsLoading(true)
    setRefreshToken((token) => token + 1)
  }

  function openEditForm(product: ManagedProduct) {
    setEditing(product)
    setForm(toProductForm(product))
    setFormError(null)
    setFeedback(null)
  }

  function closeEditForm() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) {
      return
    }
    setFormError(null)
    setFeedback(null)

    const price = Number(form.price)
    const compareAtPrice = form.compareAtPrice.trim()
    if (!Number.isFinite(price) || price < 0) {
      setFormError("Enter a valid product price.")
      return
    }
    if (
      compareAtPrice &&
      (!Number.isFinite(Number(compareAtPrice)) || Number(compareAtPrice) <= price)
    ) {
      setFormError("The original price must be greater than the product price.")
      return
    }

    const input: ManagedProductUpdate = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      description: form.description.trim() || null,
      imageKey: form.imageKey.trim(),
      price: form.price.trim(),
      compareAtPrice: compareAtPrice || null,
    }

    setIsSaving(true)
    try {
      await updateManagedProduct(editing.id, input)
      setFeedback(`"${editing.name}" was updated.`)
      closeEditForm()
      reload()
    } catch (cause: unknown) {
      setFormError(getErrorMessage(cause, "Could not update this product."))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(product: ManagedProduct) {
    setDeletingId(product.id)
    setError(null)
    setFeedback(null)
    try {
      await deleteManagedProduct(product.id)
      setFeedback(`"${product.name}" was removed from your store.`)
      setConfirmDeleteId(null)
      reload()
    } catch (cause: unknown) {
      setError(getErrorMessage(cause, "Could not delete this product."))
    } finally {
      setDeletingId(null)
    }
  }

  function productActions(product: ManagedProduct) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="inline-flex items-center gap-1 rounded-md bg-[#d8efde] px-2.5 py-1.5 text-[11px] font-bold text-[#15803d] hover:bg-[#c3e6cb]"
          onClick={() => openEditForm(product)}
          type="button"
        >
          <Pencil aria-hidden="true" size={12} />
          Edit
        </button>
        {confirmDeleteId === product.id ? (
          <>
            <button
              className="rounded-md bg-[#dc2626] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#b91c1c] disabled:opacity-60"
              disabled={deletingId === product.id}
              onClick={() => void handleDelete(product)}
              type="button"
            >
              {deletingId === product.id ? "Deleting..." : "Confirm"}
            </button>
            <button
              className="rounded-md bg-[#eef2ee] px-2.5 py-1.5 text-[11px] font-bold text-[#55685c]"
              onClick={() => setConfirmDeleteId(null)}
              type="button"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            className="inline-flex items-center gap-1 rounded-md bg-[#fee2e2] px-2.5 py-1.5 text-[11px] font-bold text-[#dc2626] hover:bg-[#fecaca]"
            onClick={() => setConfirmDeleteId(product.id)}
            type="button"
          >
            <Trash2 aria-hidden="true" size={12} />
            Delete
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          My Store
        </h1>
        <p className="mt-1 text-[12px] text-[#7a8b80]">
          View and manage products from your assigned store.
        </p>
      </div>

      {(error ?? loadError) && (
        <div
          aria-live="assertive"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
          role="alert"
        >
          <span>{error ?? loadError}</span>
          <button className="font-bold underline" onClick={reload} type="button">
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <p
          aria-live="polite"
          className="rounded-xl border border-[#ccebd3] bg-[#eef8f0] px-4 py-2.5 text-[12px] font-semibold text-[#15803d]"
        >
          {feedback}
        </p>
      )}

      {editing && (
        <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-bold text-[#1b3023]">
              Edit {editing.name}
            </h2>
            <button
              aria-label="Close edit form"
              className="rounded-lg p-1 text-[#7a8b80] hover:bg-[#f2f7f2]"
              onClick={closeEditForm}
              type="button"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Product name
                <input
                  className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  maxLength={200}
                  minLength={2}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                  value={form.name}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Category
                <select
                  className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      categoryId: event.target.value,
                    }))
                  }
                  required
                  value={form.categoryId}
                >
                  {!categoryNames.has(form.categoryId) && form.categoryId && (
                    <option value={form.categoryId}>Current category</option>
                  )}
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Price
                <input
                  className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  min="0"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, price: event.target.value }))
                  }
                  required
                  step="0.01"
                  type="number"
                  value={form.price}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Original price (optional)
                <input
                  className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  min="0"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      compareAtPrice: event.target.value,
                    }))
                  }
                  step="0.01"
                  type="number"
                  value={form.compareAtPrice}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053] sm:col-span-2">
                Product image URL or key
                <input
                  className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  maxLength={512}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      imageKey: event.target.value,
                    }))
                  }
                  value={form.imageKey}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053] sm:col-span-2 lg:col-span-3">
                Description
                <textarea
                  className="min-h-20 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 py-2 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  maxLength={5000}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  value={form.description}
                />
              </label>
            </div>

            {formError && (
              <p
                aria-live="assertive"
                className="rounded-lg bg-[#fef2f2] px-3 py-2 text-[12px] font-medium text-[#b42318]"
                role="alert"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="bg-[#14532d] text-white hover:bg-[#1d683b]"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
              <Button
                className="text-[#55685c] hover:bg-[#f2f7f2]"
                onClick={closeEditForm}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-4 shadow-[0_6px_24px_rgba(20,83,45,0.03)] sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1b3023]">Store Products</h2>
          {!isLoading && !loadError && (
            <span className="text-[11px] text-[#7a8b80]">
              {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}
            </span>
          )}
        </div>

        {isLoading ? (
          <p aria-live="polite" className="py-12 text-center text-[12px] text-[#7a8b80]">
            Loading your store products...
          </p>
        ) : loadError ? (
          <p className="py-8 text-center text-[12px] text-[#7a8b80]">
            Products could not be displayed.
          </p>
        ) : visibleProducts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Store aria-hidden="true" className="text-[#9aa99f]" size={30} />
            <p className="text-[12px] text-[#7a8b80]">
              {normalizedQuery
                ? `No products match “${query}”.`
                : "No products are assigned to your store yet."}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {visibleProducts.map((product) => (
                <article
                  className="rounded-xl border border-[#edf1ed] p-3"
                  key={product.id}
                >
                  <div className="flex gap-3">
                    <CategoryImage
                      alt={product.name}
                      className="size-16 shrink-0 rounded-lg bg-[#f4f7f3] object-cover"
                      fallbackSrc={resolveProductFallbackSrc(product.name)}
                      height={64}
                      imageKey={product.imageKey}
                      width={64}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[13px] font-bold text-[#1b3023]">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#7a8b80]">
                        {categoryNames.get(product.categoryId ?? "") ?? "Uncategorized"}
                      </p>
                      <p className="mt-1 text-[12px] font-semibold text-[#33473b]">
                        {formatProductPrice(product)}
                        {formatProductDiscount(product) && (
                          <span className="ml-1.5 text-[10px] font-bold text-[#15803d]">
                            {formatProductDiscount(product)}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7a8b80]">
                        Stock: {product.stock}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 border-t border-[#edf1ed] pt-3">
                    {productActions(product)}
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                    <th className="pb-2.5 pr-3 font-semibold">Image</th>
                    <th className="pb-2.5 pr-3 font-semibold">Product</th>
                    <th className="pb-2.5 pr-3 font-semibold">Category</th>
                    <th className="pb-2.5 pr-3 font-semibold">Price</th>
                    <th className="pb-2.5 pr-3 font-semibold">Discount</th>
                    <th className="pb-2.5 pr-3 font-semibold">Stock</th>
                    <th className="pb-2.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product) => (
                    <tr
                      className="border-b border-[#f2f5f2] text-[12px] text-[#33473b] last:border-0"
                      key={product.id}
                    >
                      <td className="py-3 pr-3">
                        <CategoryImage
                          alt={product.name}
                          className="size-12 rounded-lg bg-[#f4f7f3] object-cover"
                          fallbackSrc={resolveProductFallbackSrc(product.name)}
                          height={48}
                          imageKey={product.imageKey}
                          width={48}
                        />
                      </td>
                      <td className="py-3 pr-3 font-semibold text-[#1b3023]">
                        {product.name}
                      </td>
                      <td className="py-3 pr-3">
                        {categoryNames.get(product.categoryId ?? "") ?? "Uncategorized"}
                      </td>
                      <td className="py-3 pr-3">{formatProductPrice(product)}</td>
                      <td className="py-3 pr-3">
                        {formatProductDiscount(product) ?? "—"}
                      </td>
                      <td className="py-3 pr-3">{product.stock}</td>
                      <td className="py-3">{productActions(product)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
