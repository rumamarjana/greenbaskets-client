import { DashboardApiError, requestJson } from "./dashboard-api.ts"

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
  return typeof value === "object" && value !== null && !Array.isArray(value)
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
    imageKey:
      typeof record.imageKey === "string"
        ? record.imageKey
        : typeof record.imageUrl === "string"
          ? record.imageUrl
          : null,
    sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
    isActive: record.isActive !== false,
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

// requestJson unwraps the server's `{ data, pagination }` envelope, so the
// GET response arrives here as the `data` array of CategoryListResponse.
async function loadCategories(path: string): Promise<Category[]> {
  const data = await requestJson(path)
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid category list.",
    )
  }
  const seenIds = new Set<string>()
  const seenKeys = new Set<string>()
  const categories = data
    .map(toCategory)
    .filter((category): category is Category => category !== null)
    .filter((category) => {
      const key = (category.slug || category.name.trim().toLowerCase()).toLowerCase()
      if (seenIds.has(category.id) || seenKeys.has(key)) {
        return false
      }
      seenIds.add(category.id)
      seenKeys.add(key)
      return true
    })
  return categories.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
}

export async function fetchCategories(): Promise<Category[]> {
  return loadCategories("/categories?includeInactive=true&limit=100")
}

/** Public active-category list for customers (no admin session required). */
export async function fetchActiveCategories(): Promise<Category[]> {
  return loadCategories("/categories?limit=100")
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const data = await requestJson("/categories", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  const category = toCategory(data)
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
  const data = await requestJson(`/categories/${encodeURIComponent(categoryId)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  const category = toCategory(data)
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
