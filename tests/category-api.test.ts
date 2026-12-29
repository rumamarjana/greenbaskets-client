import assert from "node:assert/strict"
import test from "node:test"

import {
  createCategory,
  fetchActiveCategories,
  fetchCategories,
  updateCategory,
  type Category,
} from "../lib/category-api.ts"
import {
  CATEGORY_IMAGE_FALLBACK,
  resolveCategoryImageSrc,
} from "../lib/category-image.ts"
import { filterCategoriesByName, slugifyCategoryName } from "../lib/category-data.ts"
import { DashboardApiError } from "../lib/dashboard-api.ts"

const sampleCategories = [
  {
    name: "Fresh Produce",
    slug: "fresh-produce",
    parentId: null,
    sortOrder: 10,
    isActive: true,
  },
  {
    name: "Dairy & Eggs",
    slug: "dairy-and-eggs",
    parentId: "parent-1",
    sortOrder: 20,
    isActive: false,
  },
]

test("slugifyCategoryName produces URL-safe slugs", () => {
  assert.equal(slugifyCategoryName("Fresh Produce"), "fresh-produce")
  assert.equal(slugifyCategoryName("Dairy & Eggs"), "dairy-and-eggs")
  assert.equal(slugifyCategoryName("  Organic  Fruits!  "), "organic-fruits")
  assert.equal(slugifyCategoryName("Bakery"), "bakery")
})

test("filterCategoriesByName matches name, slug, parent, and sort order", () => {
  assert.equal(filterCategoriesByName(sampleCategories, "").length, 2)
  assert.deepEqual(
    filterCategoriesByName(sampleCategories, "dairy").map((item) => item.slug),
    ["dairy-and-eggs"],
  )
  assert.equal(filterCategoriesByName(sampleCategories, "parent-1").length, 1)
  assert.equal(filterCategoriesByName(sampleCategories, "10").length, 1)
  assert.equal(filterCategoriesByName(sampleCategories, "missing").length, 0)
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

async function withMockFetch<T>(
  handler: (url: string, init?: RequestInit) => Response,
  run: () => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch
  const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
  process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:4000"
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init))) as typeof fetch
  try {
    return await run()
  } finally {
    globalThis.fetch = originalFetch
    if (originalServerUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SERVER_URL
    } else {
      process.env.NEXT_PUBLIC_SERVER_URL = originalServerUrl
    }
  }
}

const produce: Category = {
  id: "507f1f77bcf86cd799439011",
  name: "Fresh Produce",
  slug: "fresh-produce",
  parentId: null,
  imageKey: "categories/fresh-produce.png",
  sortOrder: 10,
  isActive: true,
  createdAt: "2026-12-23T00:00:00.000Z",
  updatedAt: "2026-12-23T00:00:00.000Z",
}

const dairy: Category = {
  id: "507f1f77bcf86cd799439012",
  name: "Dairy & Eggs",
  slug: "dairy-and-eggs",
  parentId: produce.id,
  imageKey: null,
  sortOrder: 20,
  isActive: false,
  createdAt: "2026-12-23T00:00:00.000Z",
  updatedAt: "2026-12-23T00:00:00.000Z",
}

test("fetchCategories reads the backend paginated GET response", async () => {
  const requestedUrls: string[] = []
  const categories = await withMockFetch(
    (url) => {
      requestedUrls.push(url)
      return jsonResponse({
        data: [dairy, produce],
        pagination: {
          page: 1,
          limit: 100,
          totalItems: 2,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
        },
      })
    },
    () => fetchCategories(),
  )

  assert.deepEqual(requestedUrls, [
    "http://localhost:4000/api/v1/categories?includeInactive=true&limit=100",
  ])
  assert.deepEqual(
    categories.map((category) => category.slug),
    ["fresh-produce", "dairy-and-eggs"],
  )
  assert.equal(categories[0]?.imageKey, "categories/fresh-produce.png")
  assert.equal(categories[1]?.parentId, produce.id)
  assert.equal(categories[1]?.isActive, false)
})

test("fetchCategories rejects an invalid category list", async () => {
  await withMockFetch(
    () => jsonResponse({ data: { categories: [] } }),
    async () => {
      await assert.rejects(
        () => fetchCategories(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.code === "INVALID_RESPONSE" &&
          error.message === "The server returned an invalid category list.",
      )
    },
  )
})

test("fetchActiveCategories removes duplicate categories from the filter list", async () => {
  const duplicateId = { ...produce }
  const duplicateName = { ...produce, id: "507f1f77bcf86cd799439019" }
  const categories = await withMockFetch(
    () => jsonResponse({ data: [produce, duplicateId, duplicateName] }),
    () => fetchActiveCategories(),
  )

  assert.deepEqual(categories.map((category) => category.id), [produce.id])
})

test("createCategory reads the backend POST response", async () => {
  const input = {
    name: produce.name,
    slug: produce.slug,
    parentId: null,
    imageKey: produce.imageKey,
    sortOrder: produce.sortOrder,
  }
  let request: { url: string; method?: string; body: unknown } | null = null

  const created = await withMockFetch(
    (url, init) => {
      request = {
        url,
        method: init?.method,
        body: JSON.parse(String(init?.body)),
      }
      return jsonResponse({ data: produce }, 201)
    },
    () => createCategory(input),
  )

  assert.deepEqual(request, {
    url: "http://localhost:4000/api/v1/categories",
    method: "POST",
    body: input,
  })
  assert.deepEqual(created, produce)
})

test("updateCategory reads the backend PATCH response and preserves imageKey", async () => {
  let sentBody: unknown = null
  const updated = await withMockFetch(
    (_url, init) => {
      sentBody = JSON.parse(String(init?.body))
      return jsonResponse({
        data: { ...produce, imageKey: produce.imageKey, isActive: false },
      })
    },
    () =>
      updateCategory(produce.id, {
        imageKey: produce.imageKey,
        isActive: false,
      }),
  )

  assert.deepEqual(sentBody, {
    imageKey: produce.imageKey,
    isActive: false,
  })
  assert.equal(updated.id, produce.id)
  assert.equal(updated.imageKey, produce.imageKey)
  assert.equal(updated.isActive, false)
})

test("fetchCategories maps category image URLs and imageUrl aliases", async () => {
  const imageUrl = "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600"
  const categories = await withMockFetch(
    () =>
      jsonResponse({
        data: [
          { ...produce, imageKey: imageUrl },
          { ...dairy, imageKey: null, imageUrl: "https://images.example.com/dairy.png" },
        ],
        pagination: { totalItems: 2 },
      }),
    () => fetchCategories(),
  )

  assert.equal(categories[0]?.imageKey, imageUrl)
  assert.equal(categories[1]?.imageKey, "https://images.example.com/dairy.png")
  assert.equal(resolveCategoryImageSrc(categories[0]?.imageKey), imageUrl)
})

test("fetchActiveCategories requests the public active category list", async () => {
  const requestedUrls: string[] = []
  const categories = await withMockFetch(
    (url) => {
      requestedUrls.push(url)
      return jsonResponse({ data: [produce], pagination: { totalItems: 1 } })
    },
    () => fetchActiveCategories(),
  )

  assert.deepEqual(requestedUrls, [
    "http://localhost:4000/api/v1/categories?limit=100",
  ])
  assert.deepEqual(categories, [produce])
})

test("resolveCategoryImageSrc resolves URLs, storage keys, and fallbacks", () => {
  const url = "https://cdn.example.com/categories/fresh-produce.png"
  assert.equal(resolveCategoryImageSrc(url), url)
  assert.equal(resolveCategoryImageSrc("/categories/fresh-produce.png"), "/categories/fresh-produce.png")
  assert.equal(resolveCategoryImageSrc("categories/fresh-produce.png"), "/categories/fresh-produce.png")
  assert.equal(resolveCategoryImageSrc(null), CATEGORY_IMAGE_FALLBACK)
  assert.equal(resolveCategoryImageSrc(""), CATEGORY_IMAGE_FALLBACK)
  assert.equal(resolveCategoryImageSrc("javascript:alert(1)"), CATEGORY_IMAGE_FALLBACK)
})
