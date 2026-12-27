import assert from "node:assert/strict"
import test from "node:test"

import { formatAdminMoney } from "../lib/admin-data.ts"
import {
  DashboardApiError,
  fetchAdminOverview,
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
  totalUsers: 10,
  customers: 7,
  storeManagers: 2,
  activeStores: 3,
  products: 42,
  orders: 8,
  confirmedOrders: 5,
  successfulPaymentRevenue: { amount: "1234.50", currency: "BDT" },
  revenueByCurrency: [{ amount: "1234.50", currency: "BDT" }],
  monthlyTrend: [
    {
      month: "2026-12",
      label: "Dec",
      revenue: { amount: "1234.50", currency: "BDT" },
      orders: 8,
    },
  ],
  orderStatusBreakdown: [
    { status: "Paid", count: 5 },
    { status: "Pending", count: 3 },
  ],
  topProducts: [
    {
      productId: "507f1f77bcf86cd799439011",
      name: "Organic Bananas",
      unitsSold: 12,
      revenue: { amount: "240.00", currency: "BDT" },
    },
  ],
  latestOrders: [
    {
      id: "507f1f77bcf86cd799439099",
      userId: "customer-1",
      customer: { userId: "customer-1", name: "Asha", email: "asha@example.com" },
      storeId: "507f1f77bcf86cd799439022",
      orderStatus: "confirmed",
      paymentStatus: "paid",
      pricing: {
        subtotal: { amount: "100.00", currency: "BDT" },
        total: { amount: "120.00", currency: "BDT" },
        currency: "BDT",
      },
      itemCount: 3,
      createdAt: "2026-12-27T10:00:00.000Z",
      updatedAt: "2026-12-27T10:05:00.000Z",
    },
  ],
}

test("formatAdminMoney formats decimal strings with currency awareness", () => {
  assert.equal(formatAdminMoney("1234.50", "BDT"), "BDT 1,234.50")
  assert.equal(formatAdminMoney("29.99", "USD"), "$29.99")
  assert.equal(formatAdminMoney("0.00", "BDT"), "BDT 0.00")
  assert.equal(formatAdminMoney("unknown", "USD"), "$unknown")
})

test("fetchAdminOverview loads and normalizes the admin analytics payload", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/admin/overview")
      assert.equal(init?.credentials, "include")
      return jsonResponse({ data: overviewPayload })
    },
    async () => {
      const overview = await fetchAdminOverview()
      assert.equal(overview.totalUsers, 10)
      assert.equal(overview.confirmedOrders, 5)
      assert.deepEqual(overview.successfulPaymentRevenue, {
        amount: "1234.50",
        currency: "BDT",
      })
      assert.equal(overview.monthlyTrend.length, 1)
      assert.equal(overview.monthlyTrend[0].revenue.amount, "1234.50")
      assert.deepEqual(overview.orderStatusBreakdown, [
        { status: "Paid", count: 5 },
        { status: "Pending", count: 3 },
      ])
      assert.equal(overview.topProducts[0].unitsSold, 12)
      assert.equal(overview.latestOrders[0].customer?.name, "Asha")
    },
  )
})

test("fetchAdminOverview handles empty data and surfaces API errors", async () => {
  const empty = {
    totalUsers: 0,
    customers: 0,
    storeManagers: 0,
    activeStores: 0,
    products: 0,
    orders: 0,
    confirmedOrders: 0,
    successfulPaymentRevenue: { amount: "0.00", currency: "BDT" },
    revenueByCurrency: [],
    monthlyTrend: [],
    orderStatusBreakdown: [],
    topProducts: [],
    latestOrders: [],
  }

  await withMockFetch(
    () => jsonResponse({ data: empty }),
    async () => {
      const overview = await fetchAdminOverview()
      assert.equal(overview.orders, 0)
      assert.deepEqual(overview.topProducts, [])
      assert.deepEqual(overview.latestOrders, [])
    },
  )

  await withMockFetch(
    () => jsonResponse({ error: { code: "FORBIDDEN", message: "Forbidden" } }, 403),
    async () => {
      await assert.rejects(
        fetchAdminOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 403 &&
          error.code === "FORBIDDEN",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { totalUsers: 1 } }),
    async () => {
      await assert.rejects(
        fetchAdminOverview(),
        (error: unknown) =>
          error instanceof DashboardApiError && error.code === "INVALID_RESPONSE",
      )
    },
  )
})
