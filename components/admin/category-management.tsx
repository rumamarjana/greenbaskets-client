"use client"

import { Boxes, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CategoryImage } from "@/components/category-image"
import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { StatCard } from "@/components/admin/stat-card"
import { TableRowsSkeleton } from "@/components/ui/loading-skeleton"
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
  type Category,
  type CategoryInput,
} from "@/lib/category-api"
import { filterCategoriesByName, slugifyCategoryName } from "@/lib/category-data"
import { DashboardApiError } from "@/lib/dashboard-api"
import { cn } from "@/lib/utils"

type LoadedCategories = {
  token: number
  categories: Category[]
  error: string | null
}

type FormState = {
  name: string
  slug: string
  parentId: string
  imageKey: string
  sortOrder: string
}

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  parentId: "",
  imageKey: "",
  sortOrder: "0",
}

function toFormState(category: Category): FormState {
  return {
    name: category.name,
    slug: category.slug,
    parentId: category.parentId ?? "",
    imageKey: category.imageKey ?? "",
    sortOrder: String(category.sortOrder),
  }
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

export function CategoryManagement() {
  const { query } = useDashboardSearch()
  const [data, setData] = useState<LoadedCategories | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [editing, setEditing] = useState<Category | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [slugEdited, setSlugEdited] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCategories()
      .then((categories) => {
        if (!cancelled) {
          setData({ token: refreshToken, categories, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setData({
            token: refreshToken,
            categories: [],
            error: errorMessage(cause, "Could not load categories."),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [refreshToken])

  const isLoading = data?.token !== refreshToken
  const categories = isLoading ? [] : data.categories
  const loadError = isLoading ? null : data.error
  const displayedError = error ?? loadError

  const normalizedQuery = query.trim().toLowerCase()
  const visibleCategories = filterCategoriesByName(categories, query)

  const nameById = new Map(categories.map((category) => [category.id, category.name]))
  const activeCount = categories.filter((category) => category.isActive).length
  const inactiveCount = categories.length - activeCount

  function reload() {
    setError(null)
    setRefreshToken((token) => token + 1)
  }

  function openCreateForm() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setSlugEdited(false)
    setFormError(null)
    setShowForm(true)
  }

  function openEditForm(category: Category) {
    setEditing(category)
    setForm(toFormState(category))
    setSlugEdited(true)
    setFormError(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditing(null)
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFeedback(null)

    const name = form.name.trim()
    const slug = form.slug.trim()
    const sortOrder = Number(form.sortOrder)
    if (name.length < 2 || name.length > 80) {
      setFormError("Name must be between 2 and 80 characters.")
      return
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setFormError("Slug must use lowercase letters, numbers, and hyphens.")
      return
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
      setFormError("Sort order must be a whole number between 0 and 100000.")
      return
    }

    const payload: CategoryInput = {
      name,
      slug,
      parentId: form.parentId || null,
      imageKey: form.imageKey.trim() || null,
      sortOrder,
    }

    setIsSubmitting(true)
    try {
      if (editing) {
        const updated = await updateCategory(editing.id, payload)
        setFeedback(`Category "${updated.name}" updated.`)
      } else {
        const created = await createCategory(payload)
        setFeedback(`Category "${created.name}" created.`)
      }
      closeForm()
      reload()
    } catch (cause: unknown) {
      setFormError(errorMessage(cause, "Could not save the category."))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleToggleActive(category: Category) {
    setUpdatingId(category.id)
    setError(null)
    setFeedback(null)
    try {
      const updated = await updateCategory(category.id, {
        isActive: !category.isActive,
      })
      setFeedback(
        `Category "${updated.name}" is now ${updated.isActive ? "active" : "inactive"}.`,
      )
      reload()
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Could not update the category status."))
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleDelete(category: Category) {
    setUpdatingId(category.id)
    setError(null)
    setFeedback(null)
    try {
      await deleteCategory(category.id)
      setFeedback(`Category "${category.name}" deactivated.`)
      setConfirmDeleteId(null)
      reload()
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Could not deactivate the category."))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-330 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Categories
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Create, organize, and manage product categories.
          </p>
        </div>
        <Button
          className="bg-[#14532d] text-white hover:bg-[#1d683b]"
          onClick={openCreateForm}
          type="button"
        >
          <Plus aria-hidden="true" size={15} />
          Add Category
        </Button>
      </div>

      <section
        aria-label="Category summary"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
      >
        <StatCard
          icon="box"
          label="Total Categories"
          tone="green"
          value={String(categories.length)}
        />
        <StatCard
          icon="check"
          label="Active"
          tone="teal"
          value={String(activeCount)}
        />
        <StatCard
          icon="x"
          label="Inactive"
          tone="red"
          value={String(inactiveCount)}
        />
      </section>

      {displayedError && (
        <div
          aria-live="assertive"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[11px] font-medium text-[#b42318]"
          role="alert"
        >
          <span>{displayedError}</span>
          <button className="font-bold underline" onClick={reload} type="button">
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <p
          aria-live="polite"
          className="rounded-xl border border-[#ccebd3] bg-[#eef8f0] px-4 py-2.5 text-[11px] font-semibold text-[#15803d]"
        >
          {feedback}
        </p>
      )}

      {showForm && (
        <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1b3023]">
              <Boxes aria-hidden="true" className="text-[#14532d]" size={17} />
              {editing ? `Edit "${editing.name}"` : "Add Category"}
            </h2>
            <button
              aria-label="Close form"
              className="rounded-lg p-1 text-[#7a8b80] hover:bg-[#f2f7f2]"
              onClick={closeForm}
              type="button"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Name *
                <input
                  className="h-9 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[12px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  maxLength={80}
                  onChange={(event) => {
                    const name = event.target.value
                    setForm((current) => ({
                      ...current,
                      name,
                      slug: slugEdited ? current.slug : slugifyCategoryName(name),
                    }))
                  }}
                  required
                  value={form.name}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Slug *
                <input
                  className="h-9 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[12px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  onChange={(event) => {
                    setSlugEdited(true)
                    setForm((current) => ({ ...current, slug: event.target.value }))
                  }}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  required
                  value={form.slug}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Parent category
                <select
                  className="h-9 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[12px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      parentId: event.target.value,
                    }))
                  }
                  value={form.parentId}
                >
                  <option value="">None (root)</option>
                  {categories
                    .filter(
                      (category) =>
                        category.isActive && category.id !== editing?.id,
                    )
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053]">
                Sort order
                <input
                  className="h-9 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[12px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  min={0}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      sortOrder: event.target.value,
                    }))
                  }
                  type="number"
                  value={form.sortOrder}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#4c6053] sm:col-span-2">
                Image URL or key (optional)
                <input
                  className="h-9 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-3 text-[12px] text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                  maxLength={512}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      imageKey: event.target.value,
                    }))
                  }
                  placeholder="https://example.com/categories/fresh-produce.png"
                  value={form.imageKey}
                />
              </label>
            </div>

            {formError && (
              <p
                aria-live="assertive"
                className="rounded-lg bg-[#fef2f2] px-3 py-2 text-[11px] font-medium text-[#b42318]"
                role="alert"
              >
                {formError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <Button
                className="bg-[#14532d] text-white hover:bg-[#1d683b]"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting && (
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                )}
                {isSubmitting
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Create category"}
              </Button>
              <Button
                className="text-[#55685c] hover:bg-[#f2f7f2]"
                onClick={closeForm}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <h2 className="mb-4 text-[15px] font-bold text-[#1b3023]">
          All Categories
        </h2>

        {isLoading ? (
          <TableRowsSkeleton columns={4} rows={4} />
        ) : visibleCategories.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Boxes aria-hidden="true" className="text-[#9aa99f]" size={28} />
            <p className="text-[12px] text-[#7a8b80]">
              {normalizedQuery
                ? `No categories match “${query}”.`
                : "No categories yet. Add your first category to get started."}
            </p>
            {!normalizedQuery && (
              <Button
                className="bg-[#14532d] text-white hover:bg-[#1d683b]"
                onClick={openCreateForm}
                type="button"
              >
                <Plus aria-hidden="true" size={14} />
                Add Category
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-190
             border-collapse text-left">
              <thead>
                <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                  <th className="pb-2.5 pr-3 font-semibold">Image</th>
                  <th className="pb-2.5 pr-3 font-semibold">Name</th>
                  <th className="pb-2.5 pr-3 font-semibold">Slug</th>
                  <th className="pb-2.5 pr-3 font-semibold">Parent</th>
                  <th className="pb-2.5 pr-3 font-semibold">Sort Order</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 pl-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleCategories.map((category) => (
                  <tr
                    className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                    key={category.id}
                  >
                    <td className="py-3 pr-3">
                      <CategoryImage
                        alt={category.name}
                        className="size-14 rounded-lg object-cover"
                        height={56}
                        imageKey={category.imageKey}
                        width={56}
                      />
                    </td>
                    <td className="py-3 pr-3 font-semibold text-[#1b3023]">
                      {category.name}
                    </td>
                    <td className="py-3 pr-3">{category.slug}</td>
                    <td className="py-3 pr-3">
                      {category.parentId
                        ? nameById.get(category.parentId) ?? "—"
                        : "Root"}
                    </td>
                    <td className="py-3 pr-3">{category.sortOrder}</td>
                    <td className="py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                          category.isActive
                            ? "bg-[#e6f7eb] text-[#15803d]"
                            : "bg-[#feecec] text-[#dc2626]",
                        )}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          className="inline-flex items-center gap-1 rounded-md bg-[#d8efde] px-2.5 py-1 text-[10px] font-bold text-[#15803d] hover:bg-[#c3e6cb]"
                          onClick={() => openEditForm(category)}
                          type="button"
                        >
                          <Pencil aria-hidden="true" size={11} />
                          Edit
                        </button>

                        {!category.isActive ? (
                          <button
                            className="rounded-md bg-[#d8e9ff] px-2.5 py-1 text-[10px] font-bold text-[#2563eb] hover:bg-[#c3ddff] disabled:opacity-60"
                            disabled={updatingId === category.id}
                            onClick={() => void handleToggleActive(category)}
                            type="button"
                          >
                            {updatingId === category.id && (
                              <LoaderCircle
                                aria-hidden="true"
                                className="mr-1 inline animate-spin"
                                size={11}
                              />
                            )}
                            Activate
                          </button>
                        ) : confirmDeleteId === category.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              className="rounded-md bg-[#dc2626] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#b91c1c] disabled:opacity-60"
                              disabled={updatingId === category.id}
                              onClick={() => void handleDelete(category)}
                              type="button"
                            >
                              {updatingId === category.id && (
                                <LoaderCircle
                                  aria-hidden="true"
                                  className="mr-1 inline animate-spin"
                                  size={11}
                                />
                              )}
                              Confirm
                            </button>
                            <button
                              className="rounded-md bg-[#eef2ee] px-2 py-1 text-[10px] font-bold text-[#55685c]"
                              onClick={() => setConfirmDeleteId(null)}
                              type="button"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            className="inline-flex items-center gap-1 rounded-md bg-[#fee2e2] px-2.5 py-1 text-[10px] font-bold text-[#dc2626] hover:bg-[#fecaca]"
                            onClick={() => setConfirmDeleteId(category.id)}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={11} />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
