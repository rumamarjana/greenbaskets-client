import assert from "node:assert/strict"
import test from "node:test"

import {
  DashboardApiError,
  fetchCustomerOverview,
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
  totalOrders: 6,
  totalSpending: { amount: "140.00", currency: "BDT" },
  spendingByCurrency: [{ amount: "140.00", currency: "BDT" }],
  pendingOrders: 1,
  deliveredOrders: 2,
  recentOrders: [
    {
      id: "507f1f77bcf86cd799439099",
      storeId: "507f1f77bcf86cd799439011",
      orderStatus: "delivered",
      paymentStatus: "paid",
      total: { amount: "40.00", currency: "BDT" },
      itemCount: 3,
      createdAt: "2026-12-27T10:00:00.000Z",
      updatedAt: "2026-12-27T10:05:00.000Z",
    },
  ],
}

test("fetchCustomerOverview loads and normalizes the customer analytics payload", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/customer/overview")
      assert.equal(init?.credentials, "include")
      return jsonResponse({ data: overviewPayload })
    },
    async () => {
      const overview = await fetchCustomerOverview()
      assert.equal(overview.totalOrders, 6)
      assert.equal(overview.pendingOrders, 1)
      assert.equal(overview.deliveredOrders, 2)
      assert.deepEqual(overview.totalSpending, {
        amount: "140.00",
        currency: "BDT",
      })
      assert.equal(overview.recentOrders.length, 1)
      assert.equal(overview.recentOrders[0].total.amount, "40.00")
    },
  )
})

test("fetchCustomerOverview handles empty customer data and API errors", async () => {
  const empty = {
    totalOrders: 0,
    totalSpending: { amount: "0.00", currency: "BDT" },
    spendingByCurrency: [],
    pendingOrders: 0,
    deliveredOrders: 0,
    recentOrders: [],
  }

  await withMockFetch(
    () => jsonResponse({ data: empty }),
    async () => {
      const overview = await fetchCustomerOverview()
      assert.equal(overview.totalOrders, 0)
      assert.equal(overview.totalSpending.amount, "0.00")
      assert.deepEqual(overview.recentOrders, [])
    },
  )

  await withMockFetch(
    () => jsonResponse({ error: { code: "UNAUTHORIZED", message: "Auth required" } }, 401),
    async () => {
      await assert.rejects(
        fetchCustomerOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 401 &&
          error.code === "UNAUTHORIZED",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { totalOrders: 1 } }),
    async () => {
      await assert.rejects(
        fetchCustomerOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError && error.code === "INVALID_RESPONSE",
      )
    },
  )
})
