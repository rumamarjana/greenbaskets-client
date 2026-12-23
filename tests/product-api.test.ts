import assert from "node:assert/strict"
import test from "node:test"

import { CATEGORY_IMAGE_FALLBACK } from "../lib/category-image.ts"
import {
  fetchShopProductById,
  fetchShopProducts,
  filterActiveProductsByCategory,
  formatProductAmount,
  formatProductDiscount,
  formatProductPrice,
  resolveProductFallbackSrc,
  type ShopProduct,
} from "../lib/product-api.ts"

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

async function withMockFetch<T>(
  handler: (url: string) => Response,
  run: () => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch
  const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
  process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:4000"
  globalThis.fetch = ((input: RequestInfo | URL) =>
    Promise.resolve(handler(String(input)))) as typeof fetch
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
