"use client"

import { LoaderCircle, PlusCircle, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CategoryImage } from "@/components/category-image"
import { DashboardApiError } from "@/lib/dashboard-api"
import { fetchActiveCategories, type Category } from "@/lib/category-api"
import {
  createManagedProduct,
  type ProductUnit,
} from "@/lib/product-api"

const PRODUCT_UNITS: { value: ProductUnit; label: string }[] = [
  { value: "piece", label: "Piece" },
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "litre", label: "Litre" },
  { value: "ml", label: "Millilitre (ml)" },
  { value: "pack", label: "Pack" },
]

type ProductForm = {
  name: string
  description: string
  categoryId: string
  imageKey: string
  price: string
  discountPercent: string
  unit: ProductUnit
  stock: string
}

type Toast = {
  type: "success" | "error"
  message: string
}

const INITIAL_FORM: ProductForm = {
  name: "",
  description: "",
  categoryId: "",
  imageKey: "",
  price: "",
  discountPercent: "0",
  unit: "piece",
  stock: "0",
}

function getErrorMessage(cause: unknown): string {
  return cause instanceof DashboardApiError
    ? cause.message
    : "Could not add this product. Please try again."
}

function isProductUnit(value: string): value is ProductUnit {
  return PRODUCT_UNITS.some((unit) => unit.value === value)
}

export function AddProductForm() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [form, setForm] = useState<ProductForm>(INITIAL_FORM)
  const [toast, setToast] = useState<Toast | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [hasCreated, setHasCreated] = useState(false)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchActiveCategories()
      .then((loadedCategories) => {
        if (!cancelled) {
          setCategories(loadedCategories)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setCategoryError(getErrorMessage(cause))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingCategories(false)
        }
      })

    return () => {
      cancelled = true
      if (toastTimer.current) {
        clearTimeout(toastTimer.current)
      }
      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current)
      }
    }
  }, [])

  function showToast(type: Toast["type"], message: string) {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current)
    }
    setToast({ type, message })
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }

  function updateForm<K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving || hasCreated) {
      return
    }
    const name = form.name.trim()
    const description = form.description.trim()
    const imageKey = form.imageKey.trim()
    const price = form.price.trim()
    const discountPercent = form.discountPercent.trim()
    const stock = Number(form.stock)

    if (name.length < 2 || name.length > 200) {
      showToast("error", "Product name must be between 2 and 200 characters.")
      return
    }
    if (!description || description.length > 5000) {
      showToast("error", "Enter a product description up to 5,000 characters.")
      return
    }
    if (!imageKey || imageKey.length > 512) {
      showToast("error", "Enter an image URL or storage key up to 512 characters.")
      return
    }
    if (!categories.some((category) => category.id === form.categoryId)) {
      showToast("error", "Select an active product category.")
      return
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(price)) {
      showToast("error", "Enter a price with no more than two decimal places.")
      return
    }
    if (!/^\d+$/.test(discountPercent) || Number(discountPercent) > 99) {
      showToast("error", "Discount must be a whole number between 0 and 99.")
      return
    }
    if (Number(discountPercent) > 0 && Number(price) <= 0) {
      showToast("error", "A discounted product must have a price greater than zero.")
      return
    }
    if (!Number.isSafeInteger(stock) || stock < 0) {
      showToast("error", "Stock must be a non-negative whole number.")
      return
    }

    setIsSaving(true)
    setToast(null)
    try {
      await createManagedProduct({
        name,
        description,
        categoryId: form.categoryId,
        imageKey,
        price,
        discountPercent: Number(discountPercent),
        unit: form.unit,
        stock,
      })
      setHasCreated(true)
      showToast("success", `"${name}" was added to your store.`)
      redirectTimer.current = setTimeout(() => {
        router.push("/dashboard/store-manager/my-store")
      }, 1600)
    } catch (cause: unknown) {
      showToast("error", getErrorMessage(cause))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-5">
      {toast && (
        <div
          aria-live={toast.type === "error" ? "assertive" : "polite"}
          className={`fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-[420px] items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
            toast.type === "success"
              ? "border-[#b9dfc2] bg-[#f0faf2] text-[#176b36]"
              : "border-[#fecaca] bg-[#fef2f2] text-[#b42318]"
          }`}
          role={toast.type === "error" ? "alert" : "status"}
        >
          <p className="flex-1 text-[12px] font-semibold">{toast.message}</p>
          <button
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 hover:opacity-100"
            onClick={() => setToast(null)}
            type="button"
          >
            <X aria-hidden="true" size={15} />
          </button>
        </div>
      )}

      <header className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8f5e9] text-[#14532d]">
          <PlusCircle aria-hidden="true" size={20} />
        </span>
        <div>
          <h1 className="text-[20px] font-extrabold tracking-tight text-[#1b3023]">
            Add a product
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Add the product details and inventory for your assigned store.
          </p>
        </div>
      </header>

      {categoryError && (
        <div
          aria-live="assertive"
          className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-[#b42318]"
          role="alert"
        >
          Categories could not be loaded: {categoryError}
        </div>
      )}

      <form
        className="space-y-5 rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)] sm:p-7"
        onSubmit={handleSubmit}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Product name
            <input
              autoComplete="off"
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              maxLength={200}
              minLength={2}
              onChange={(event) => updateForm("name", event.target.value)}
              required
              value={form.name}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Category
            <select
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              disabled={isLoadingCategories || categories.length === 0}
              onChange={(event) => updateForm("categoryId", event.target.value)}
              required
              value={form.categoryId}
            >
              <option value="">
                {isLoadingCategories ? "Loading categories..." : "Select a category"}
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Price (BDT)
            <input
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              min="0"
              onChange={(event) => updateForm("price", event.target.value)}
              required
              step="0.01"
              type="number"
              value={form.price}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Discount (%)
            <input
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              max="99"
              min="0"
              onChange={(event) => updateForm("discountPercent", event.target.value)}
              required
              step="1"
              type="number"
              value={form.discountPercent}
            />
            <span className="font-normal text-[#87978c]">
              The original price is calculated from this percentage.
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Unit
            <select
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              onChange={(event) => {
                if (isProductUnit(event.target.value)) {
                  updateForm("unit", event.target.value)
                }
              }}
              value={form.unit}
            >
              {PRODUCT_UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>
                  {unit.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
            Stock quantity
            <input
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              min="0"
              onChange={(event) => updateForm("stock", event.target.value)}
              required
              step="1"
              type="number"
              value={form.stock}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053] sm:col-span-2 lg:col-span-2">
            Product image URL or storage key
            <input
              className="h-10 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              maxLength={512}
              onChange={(event) => updateForm("imageKey", event.target.value)}
              placeholder="https://... or products/..."
              required
              value={form.imageKey}
            />
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#dfe8df] bg-[#fafcf9] p-3 sm:col-span-2 lg:col-span-1">
            <CategoryImage
              alt={form.name ? `Preview of ${form.name}` : "Product image preview"}
              className="size-16 rounded-lg object-contain"
              height={64}
              imageKey={form.imageKey.trim() || null}
              width={64}
            />
            <span className="text-[11px] text-[#7a8b80]">Image preview</span>
          </div>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053] sm:col-span-2 lg:col-span-3">
            Description
            <textarea
              className="min-h-24 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 py-2 text-[13px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
              maxLength={5000}
              onChange={(event) => updateForm("description", event.target.value)}
              required
              value={form.description}
            />
          </label>
        </div>

        <p className="rounded-lg bg-[#f4f8f4] px-3 py-2.5 text-[11px] text-[#617267]">
          This product will be assigned to your store automatically.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="bg-[#14532d] text-white hover:bg-[#1d683b]"
            disabled={
              isSaving ||
              hasCreated ||
              isLoadingCategories ||
              categories.length === 0 ||
              Boolean(categoryError)
            }
            type="submit"
          >
            {isSaving || hasCreated ? (
              <>
                {isSaving && (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                )}
                {hasCreated ? "Opening My Store..." : "Adding product..."}
              </>
            ) : (
              "Add product"
            )}
          </Button>
          <Button
            className="text-[#55685c] hover:bg-[#f2f7f2]"
            onClick={() => router.push("/dashboard/store-manager/my-store")}
            type="button"
            variant="ghost"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
