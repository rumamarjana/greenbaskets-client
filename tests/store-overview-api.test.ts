import assert from "node:assert/strict"
import test from "node:test"

import {
  DashboardApiError,
  fetchStoreOverview,
} from "../lib/dashboard-api.ts"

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

const overviewPayload = {
  storeId: "507f1f77bcf86cd799439011",
  storeName: "Green Valley Market",
  totalProducts: 5,
  availableProducts: 3,
  lowStockProducts: 1,
  outOfStockProducts: 1,
  totalOrders: 4,
  pendingOrders: 1,
  completedOrders: 3,
  totalSales: { amount: "145.00", currency: "BDT" },
  salesByCurrency: [{ amount: "145.00", currency: "BDT" }],
  orderStatusBreakdown: [
    { status: "Pending", count: 1 },
    { status: "Processing", count: 1 },
    { status: "Ready for Delivery", count: 1 },
    { status: "Delivered", count: 1 },
  ],
  products: [
    {
      id: "507f1f77bcf86cd799439012",
      name: "Fresh Apples",
      price: { amount: "2.50", currency: "BDT" },
      unit: "kg",
      stock: 100,
      image: "products/apple.svg",
    },
  ],
}

test("fetchStoreOverview loads and normalizes the store analytics payload", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/store-manager/overview")
      assert.equal(init?.credentials, "include")
      return jsonResponse({ data: overviewPayload })
    },
    async () => {
      const overview = await fetchStoreOverview()
      assert.equal(overview.storeName, "Green Valley Market")
      assert.equal(overview.totalProducts, 5)
      assert.equal(overview.completedOrders, 3)
      assert.deepEqual(overview.totalSales, { amount: "145.00", currency: "BDT" })
      assert.equal(overview.orderStatusBreakdown.length, 4)
      assert.equal(overview.products[0].image, "products/apple.svg")
    },
  )
})

test("fetchStoreOverview handles empty store data and API errors", async () => {
  const empty = {
    storeId: null,
    storeName: null,
    totalProducts: 0,
    availableProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalSales: { amount: "0.00", currency: "BDT" },
    salesByCurrency: [],
    orderStatusBreakdown: [],
    products: [],
  }

  await withMockFetch(
    () => jsonResponse({ data: empty }),
    async () => {
      const overview = await fetchStoreOverview()
      assert.equal(overview.storeId, null)
      assert.equal(overview.totalSales.amount, "0.00")
      assert.deepEqual(overview.products, [])
      assert.deepEqual(overview.orderStatusBreakdown, [])
    },
  )

  await withMockFetch(
    () => jsonResponse({ error: { code: "FORBIDDEN", message: "Forbidden" } }, 403),
    async () => {
      await assert.rejects(
        fetchStoreOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 403 &&
          error.code === "FORBIDDEN",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { totalProducts: 1 } }),
    async () => {
      await assert.rejects(
        fetchStoreOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError && error.code === "INVALID_RESPONSE",
      )
    },
  )
})
