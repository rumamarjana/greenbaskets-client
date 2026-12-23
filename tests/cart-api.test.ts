import assert from "node:assert/strict"
import test from "node:test"

import {
  addCartItem,
  clearCart,
  fetchCart,
  fetchCartQuote,
  formatCartMoney,
  removeCartItem,
  updateCartItem,
  type Cart,
  type CartQuote,
} from "../lib/cart-api.ts"

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

type RecordedRequest = { url: string; method: string; body: unknown }

async function withMockFetch<T>(
  handler: (request: RecordedRequest) => Response,
  run: () => Promise<T>,
): Promise<{ result: T; requests: RecordedRequest[] }> {
  const originalFetch = globalThis.fetch
  const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
  const requests: RecordedRequest[] = []
  process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:4000"
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request: RecordedRequest = {
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    }
    requests.push(request)
    return handler(request)
  }) as typeof fetch
  try {
    return { result: await run(), requests }
  } finally {
    globalThis.fetch = originalFetch
    if (originalServerUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SERVER_URL
    } else {
      process.env.NEXT_PUBLIC_SERVER_URL = originalServerUrl
    }
  }
}

const rawQuote = {
  currency: "BDT",
  lines: [
    {
      productId: "676a12345678901234567892",
      name: "Fresh Organic Apples",
      unit: "kg",
      imageKey: "products/apples/apple-1.jpg",
      quantity: 2,
      quotedUnitPrice: { amount: "250.00", currency: "BDT" },
      currentUnitPrice: { amount: "250.00", currency: "BDT" },
      changed: false,
      available: true,
      lineTotal: { amount: "500.00", currency: "BDT" },
    },
  ],
  subtotal: { amount: "500.00", currency: "BDT" },
  deliveryFee: { amount: "0.00", currency: "BDT" },
  tax: { amount: "0.00", currency: "BDT" },
  discount: { amount: "0.00", currency: "BDT" },
  total: { amount: "500.00", currency: "BDT" },
  hasChanges: false,
}

const rawCart = {
  id: "676a12345678901234567893",
  userId: "customer-1",
  storeId: "676a12345678901234567891",
  currency: "BDT",
  items: [
    {
      productId: "676a12345678901234567892",
      quantity: 2,
      addedAt: "2026-12-20T10:00:00.000Z",
      quotedUnitPrice: "250.00",
      quotedAt: "2026-12-20T10:00:00.000Z",
    },
  ],
  status: "active",
  subtotal: "500.00",
  quote: rawQuote,
  createdAt: "2026-12-20T10:00:00.000Z",
  updatedAt: "2026-12-20T10:00:00.000Z",
}

const expectedQuote: CartQuote = rawQuote as CartQuote
const expectedCart: Cart = rawCart as Cart

test("fetchCart normalizes the server cart and quote", async () => {
  const { result, requests } = await withMockFetch(
    () => jsonResponse({ data: rawCart }),
    () => fetchCart(),
  )
  assert.deepEqual(requests, [
    { url: "http://localhost:4000/api/v1/cart", method: "GET", body: null },
  ])
  assert.deepEqual(result, expectedCart)
  assert.equal(result?.quote.lines[0]?.imageKey, "products/apples/apple-1.jpg")
  assert.equal(result?.quote.lines[0]?.unit, "kg")
  assert.equal(result?.subtotal, "500.00")
})

test("fetchCart treats CART_NOT_FOUND as an empty cart and surfaces other errors", async () => {
  const empty = await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "CART_NOT_FOUND", message: "Active cart not found." } },
        404,
      ),
    () => fetchCart(),
  )
  assert.equal(empty.result, null)

  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected." } },
        500,
      ),
    async () => {
      await assert.rejects(
        () => fetchCart(),
        (error: unknown) =>
          error instanceof Error && error.message === "Unexpected.",
      )
    },
  )
})

test("fetchCartQuote normalizes quote and handles missing carts", async () => {
  const { result } = await withMockFetch(
    () => jsonResponse({ data: rawQuote }),
    () => fetchCartQuote(),
  )
  assert.deepEqual(result, expectedQuote)

  const empty = await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "CART_NOT_FOUND", message: "Active cart not found." } },
        404,
      ),
    () => fetchCartQuote(),
  )
  assert.equal(empty.result, null)
})

test("cart mutations send only productId and quantity to the documented endpoints", async () => {
  const added = await withMockFetch(
    () => jsonResponse({ data: rawCart }),
    () => addCartItem(rawQuote.lines[0]!.productId, 2),
  )
  assert.deepEqual(added.requests, [
    {
      url: "http://localhost:4000/api/v1/cart/items",
      method: "POST",
      body: { productId: "676a12345678901234567892", quantity: 2 },
    },
  ])
  assert.deepEqual(added.result, expectedCart)

  const updated = await withMockFetch(
    () => jsonResponse({ data: rawCart }),
    () => updateCartItem(rawQuote.lines[0]!.productId, 3),
  )
  assert.deepEqual(updated.requests, [
    {
      url: "http://localhost:4000/api/v1/cart/items/676a12345678901234567892",
      method: "PATCH",
      body: { quantity: 3 },
    },
  ])

  const removed = await withMockFetch(
    () => jsonResponse({ data: rawCart }),
    () => removeCartItem(rawQuote.lines[0]!.productId),
  )
  assert.deepEqual(removed.requests, [
    {
      url: "http://localhost:4000/api/v1/cart/items/676a12345678901234567892",
      method: "DELETE",
      body: null,
    },
  ])

  const cleared = await withMockFetch(
    () => new Response(null, { status: 204 }),
    () => clearCart(),
  )
  assert.deepEqual(cleared.requests, [
    { url: "http://localhost:4000/api/v1/cart", method: "DELETE", body: null },
  ])
})

test("formatCartMoney renders money values with currency", () => {
  assert.equal(
    formatCartMoney({ amount: "500.00", currency: "BDT" }),
    "500.00 BDT",
  )
  assert.equal(formatCartMoney("500.00", "BDT"), "500.00 BDT")
  assert.equal(formatCartMoney({ amount: "", currency: "BDT" }), "")
})
