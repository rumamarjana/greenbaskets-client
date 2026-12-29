import assert from "node:assert/strict"
import test from "node:test"

import { CATEGORY_IMAGE_FALLBACK } from "../lib/category-image.ts"
import { DashboardApiError } from "../lib/dashboard-api.ts"
import {
  buildPageNumbers,
  buildShopProductsQuery,
  createManagedProduct,
  deleteManagedProduct,
  fetchManagedProducts,
  fetchShopProductById,
  fetchShopProducts,
  fetchShopProductsPage,
  filterActiveProductsByCategory,
  formatProductAmount,
  formatProductDiscount,
  formatProductPrice,
  resolveProductFallbackSrc,
  updateManagedProduct,
  type ShopProduct,
} from "../lib/product-api.ts"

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

const rawActiveProduct = {
  _id: "676a12345678901234567892",
  storeId: "676a12345678901234567891",
  categoryId: "507f1f77bcf86cd799439021",
  name: "Fresh Organic Apples",
  description: "Fresh and juicy organic apples.",
  imageKeys: ["products/apples/apple-1.jpg", "products/apples/apple-2.jpg"],
  price: { amount: { $numberDecimal: "250.00" }, currency: "BDT" },
  compareAtPrice: { amount: { $numberDecimal: "280.00" }, currency: "BDT" },
  tags: ["fresh", "organic", "fruit"],
  unit: "kg",
  status: "active",
  storeName: "Green Valley Market",
  categoryName: "Fresh Produce",
  isAvailable: true,
}

const normalizedProduct: ShopProduct = {
  id: "676a12345678901234567892",
  name: "Fresh Organic Apples",
  description: "Fresh and juicy organic apples.",
  categoryId: "507f1f77bcf86cd799439021",
  storeId: "676a12345678901234567891",
  imageKey: "products/apples/apple-1.jpg",
  imageKeys: ["products/apples/apple-1.jpg", "products/apples/apple-2.jpg"],
  price: "250.00",
  compareAtPrice: "280.00",
  currency: "BDT",
  unit: "kg",
  tags: ["fresh", "organic", "fruit"],
  storeName: "Green Valley Market",
  categoryName: "Fresh Produce",
  isAvailable: true,
}

test("fetchShopProducts normalizes live products and skips non-active entries", async () => {
  const products = await withMockFetch(
    () =>
      jsonResponse({
        data: [
          rawActiveProduct,
          {
            _id: "676a12345678901234567893",
            categoryId: "507f1f77bcf86cd799439022",
            name: "Draft Item",
            price: { amount: { $numberDecimal: "10.00" }, currency: "BDT" },
            status: "draft",
          },
          {
            _id: "676a12345678901234567894",
            categoryId: "507f1f77bcf86cd799439021",
            name: "Deleted Item",
            price: { amount: { $numberDecimal: "10.00" }, currency: "BDT" },
            status: "active",
            deletedAt: "2026-12-20T10:00:00.000Z",
          },
        ],
      }),
    () => fetchShopProducts(),
  )

  assert.deepEqual(products, [normalizedProduct])
})

test("buildPageNumbers lists all pages or a compact window with ellipses", () => {
  assert.deepEqual(buildPageNumbers(1, 1), [1])
  assert.deepEqual(buildPageNumbers(2, 4), [1, 2, 3, 4])
  assert.deepEqual(buildPageNumbers(1, 10), [1, 2, "ellipsis", 10])
  assert.deepEqual(buildPageNumbers(5, 10), [
    1,
    "ellipsis",
    4,
    5,
    6,
    "ellipsis",
    10,
  ])
  assert.deepEqual(buildPageNumbers(10, 10), [1, "ellipsis", 9, 10])
})

test("buildShopProductsQuery maps all supported filters and pagination", () => {
  assert.equal(buildShopProductsQuery({}), "")
  assert.equal(
    buildShopProductsQuery({
      q: "  Apples  ",
      categoryId: "507f1f77bcf86cd799439021",
      storeId: "676a12345678901234567891",
      minPrice: "10.00",
      maxPrice: "250.00",
      available: true,
      discounted: false,
      sort: "price_desc",
      page: 2,
      limit: 12,
    }),
    "?q=Apples&categoryId=507f1f77bcf86cd799439021&storeId=676a12345678901234567891&minPrice=10.00&maxPrice=250.00&available=true&discounted=false&sort=price_desc&page=2&limit=12",
  )
  assert.equal(buildShopProductsQuery({ available: false }), "?available=false")
})

test("fetchShopProductsPage requests filtered products and normalizes pagination", async () => {
  const requested: string[] = []
  const result = await withMockFetch(
    (url) => {
      requested.push(url)
      return jsonResponse({
        products: [rawActiveProduct],
        totalItems: 15,
        totalPages: 2,
        currentPage: 2,
        limit: 12,
        hasNext: false,
        hasPrevious: true,
      })
    },
    () =>
      fetchShopProductsPage({
        categoryId: "507f1f77bcf86cd799439021",
        sort: "price_asc",
        page: 2,
        limit: 12,
      }),
  )

  assert.deepEqual(requested, [
    "http://localhost:4000/api/v1/products?categoryId=507f1f77bcf86cd799439021&sort=price_asc&page=2&limit=12",
  ])
  assert.deepEqual(result.data, [normalizedProduct])
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 12,
    totalItems: 15,
    totalPages: 2,
    hasNext: false,
    hasPrevious: true,
  })
})

test("fetchShopProductsPage surfaces API errors and invalid responses", async () => {
  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "VALIDATION_ERROR", message: "Invalid query." } },
        400,
      ),
    async () => {
      await assert.rejects(
        () => fetchShopProductsPage({ minPrice: "-1" }),
        (error: unknown) =>
          error instanceof DashboardApiError && error.code === "VALIDATION_ERROR",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { products: [] } }),
    async () => {
      await assert.rejects(
        () => fetchShopProductsPage(),
        (error: unknown) =>
          error instanceof DashboardApiError && error.code === "INVALID_RESPONSE",
      )
    },
  )
})

test("fetchShopProductById uses the dedicated product detail endpoint", async () => {
  const requested: string[] = []
  const product = await withMockFetch(
    (url) => {
      requested.push(url)
      return jsonResponse({ data: rawActiveProduct })
    },
    () => fetchShopProductById(rawActiveProduct._id),
  )

  assert.deepEqual(requested, [
    "http://localhost:4000/api/v1/products/676a12345678901234567892",
  ])
  assert.deepEqual(product, normalizedProduct)
})

test("filterActiveProductsByCategory filters by categoryId", () => {
  const products: ShopProduct[] = [
    { ...normalizedProduct, categoryId: "cat-1" },
    {
      ...normalizedProduct,
      id: "p2",
      name: "Milk",
      categoryId: "cat-2",
      imageKeys: [],
      imageKey: null,
      price: "95.00",
      compareAtPrice: "",
      tags: [],
    },
  ]

  assert.deepEqual(
    filterActiveProductsByCategory(products, "cat-1").map((item) => item.id),
    ["676a12345678901234567892"],
  )
  assert.equal(filterActiveProductsByCategory(products, null).length, 2)
  assert.equal(filterActiveProductsByCategory(products, "cat-3").length, 0)
})

test("formatProductPrice includes currency and unit", () => {
  assert.equal(
    formatProductAmount({ price: "250.00", currency: "BDT" }),
    "250.00 BDT",
  )
  assert.equal(
    formatProductPrice({ price: "250.00", currency: "BDT", unit: "kg" }),
    "250.00 BDT / kg",
  )
  assert.equal(
    formatProductPrice({ price: "", currency: "", unit: "kg" }),
    "Price on request / kg",
  )
})

test("formatProductDiscount computes the discount from compareAtPrice", () => {
  assert.equal(formatProductDiscount({ price: "180.00", compareAtPrice: "200.00" }), "10% OFF")
  assert.equal(formatProductDiscount({ price: "250.00", compareAtPrice: "" }), null)
  assert.equal(formatProductDiscount({ price: "250.00", compareAtPrice: "200.00" }), null)
})

test("resolveProductFallbackSrc maps known products to local SVGs", () => {
  assert.equal(resolveProductFallbackSrc("Fresh Organic Apples"), "/products/apple.svg")
  assert.equal(resolveProductFallbackSrc("Fresh Red Tomatoes"), "/products/tomato.svg")
  assert.equal(resolveProductFallbackSrc("Premium Basmati Rice"), CATEGORY_IMAGE_FALLBACK)
})

test("fetchShopProducts rejects an invalid product list", async () => {
  await withMockFetch(
    () => jsonResponse({ data: { products: [] } }),
    async () => {
      await assert.rejects(
        () => fetchShopProducts(),
        (error: unknown) =>
          error instanceof Error && error.message === "The server returned an invalid product list.",
      )
    },
  )
})

test("fetchManagedProducts includes manager drafts and their stock", async () => {
  const products = await withMockFetch(
    () =>
      jsonResponse({
        data: [
          { ...rawActiveProduct, stock: 38 },
          {
            ...rawActiveProduct,
            _id: "676a12345678901234567895",
            name: "Draft Bananas",
            status: "draft",
            stock: 11,
          },
          {
            ...rawActiveProduct,
            _id: "676a12345678901234567896",
            name: "Invalid stock",
            stock: "11",
          },
        ],
      }),
    () => fetchManagedProducts(),
  )

  assert.deepEqual(
    products.map(({ id, name, stock }) => ({ id, name, stock })),
    [
      { id: rawActiveProduct._id, name: rawActiveProduct.name, stock: 38 },
      {
        id: "676a12345678901234567895",
        name: "Draft Bananas",
        stock: 11,
      },
    ],
  )
})

test("manager product mutations use the authenticated product endpoints", async () => {
  const requests: Array<{ url: string; method: string; body: string | null }> = []
  await withMockFetch(
    (url, init) => {
      requests.push({
        url,
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? init.body : null,
      })
      return jsonResponse({ data: { success: true } })
    },
    async () => {
      await createManagedProduct({
        name: "Fresh Carrots",
        description: "Locally grown carrots.",
        categoryId: "category-1",
        imageKey: "products/carrots.jpg",
        price: "90.00",
        discountPercent: 10,
        unit: "kg",
        stock: 12,
      })
      await updateManagedProduct("product-1", {
        name: "Updated Product",
        categoryId: "category-1",
        description: null,
        imageKey: "",
        price: "12.50",
        compareAtPrice: null,
      })
      await deleteManagedProduct("product-1")
    },
  )

  assert.deepEqual(requests, [
    {
      url: "http://localhost:4000/api/v1/products",
      method: "POST",
      body: JSON.stringify({
        name: "Fresh Carrots",
        description: "Locally grown carrots.",
        categoryId: "category-1",
        imageKey: "products/carrots.jpg",
        price: "90.00",
        discountPercent: 10,
        unit: "kg",
        stock: 12,
      }),
    },
    {
      url: "http://localhost:4000/api/v1/products/product-1",
      method: "PATCH",
      body: JSON.stringify({
        name: "Updated Product",
        categoryId: "category-1",
        description: null,
        imageKey: "",
        price: "12.50",
        compareAtPrice: null,
      }),
    },
    {
      url: "http://localhost:4000/api/v1/products/product-1",
      method: "DELETE",
      body: null,
    },
  ])
})
