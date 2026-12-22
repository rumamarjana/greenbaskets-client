import { DashboardApiError, requestJson } from "./dashboard-api"

export type Category = {
  id: string
  name: string
  slug: string
  parentId: string | null
  imageKey: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type CategoryListResponse = {
  data: Category[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

export type CategoryInput = {
  name: string
  slug: string
  parentId: string | null
  imageKey: string | null
  sortOrder: number
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function toCategory(value: unknown): Category | null {
  const record = asRecord(value)
  if (!record || !record.id) {
    return null
  }
  return {
    id: asString(record.id),
    name: asString(record.name),
    slug: asString(record.slug),
    parentId: typeof record.parentId === "string" ? record.parentId : null,
    imageKey: typeof record.imageKey === "string" ? record.imageKey : null,
    sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
    isActive: record.isActive !== false,
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const payload = asRecord(
    await requestJson("/categories?includeInactive=true&limit=100"),
  )
  if (!Array.isArray(payload?.data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid category list.",
    )
  }
  const categories = payload.data
    .map(toCategory)
    .filter((category): category is Category => category !== null)
  return categories.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const payload = asRecord(
    await requestJson("/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  )
  const category = toCategory(payload?.data)
  if (!category) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid category.",
    )
  }
  return category
}

export async function updateCategory(
  categoryId: string,
  input: Partial<CategoryInput> & { isActive?: boolean },
): Promise<Category> {
  const payload = asRecord(
    await requestJson(`/categories/${encodeURIComponent(categoryId)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  )
  const category = toCategory(payload?.data)
  if (!category) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid category.",
    )
  }
  return category
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await requestJson(`/categories/${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
  })
}
