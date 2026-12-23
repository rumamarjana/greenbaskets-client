import assert from "node:assert/strict"
import test from "node:test"

import {
  fetchShopProducts,
  filterActiveProductsByCategory,
  formatProductAmount,
  formatProductPrice,
  type ShopProduct,
} from "../lib/product-api.ts"

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

async function withMockFetch<T>(
  handler: () => Response,
  run: () => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch
  const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
  process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:4000"
  globalThis.fetch = (() => Promise.resolve(handler())) as typeof fetch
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

test("fetchShopProducts normalizes live products and skips non-active entries", async () => {
  const products = await withMockFetch(
    () =>
      jsonResponse({
        data: [
          {
            _id: "676a12345678901234567892",
            categoryId: "507f1f77bcf86cd799439021",
            name: "Fresh Organic Apples",
            description: "Fresh and juicy organic apples.",
            imageKeys: ["products/apples/apple-1.jpg", "products/apples/apple-2.jpg"],
            price: { amount: { $numberDecimal: "250.00" }, currency: "BDT" },
            unit: "kg",
            status: "active",
          },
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

  assert.deepEqual(products, [
    {
      id: "676a12345678901234567892",
      name: "Fresh Organic Apples",
      description: "Fresh and juicy organic apples.",
      categoryId: "507f1f77bcf86cd799439021",
      imageKey: "products/apples/apple-1.jpg",
      price: "250.00",
      currency: "BDT",
      unit: "kg",
    },
  ])
})

test("filterActiveProductsByCategory filters by categoryId", () => {
  const products: ShopProduct[] = [
    {
      id: "p1",
      name: "Apples",
      description: "",
      categoryId: "cat-1",
      imageKey: null,
      price: "250.00",
      currency: "BDT",
      unit: "kg",
    },
    {
      id: "p2",
      name: "Milk",
      description: "",
      categoryId: "cat-2",
      imageKey: null,
      price: "95.00",
      currency: "BDT",
      unit: "litre",
    },
  ]

  assert.deepEqual(
    filterActiveProductsByCategory(products, "cat-1").map((item) => item.id),
    ["p1"],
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
