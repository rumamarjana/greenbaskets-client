import assert from "node:assert/strict"
import test from "node:test"

import {
  DashboardApiError,
  fetchManagerOrder,
  fetchManagerOrders,
  updateManagerOrderStatus,
} from "../lib/order-api.ts"

const orderPayload = {
  id: "507f1f77bcf86cd799439099",
  userId: "507f1f77bcf86cd799439001",
  customer: {
    userId: "507f1f77bcf86cd799439001",
    name: "Happy Shopper",
    email: "shopper@example.com",
  },
  storeId: "507f1f77bcf86cd799439011",
  items: [
    {
      productId: "507f1f77bcf86cd799439022",
      name: "Fresh Apples",
      unit: "kg",
      imageKey: null,
      quantity: 2,
      unitPrice: { amount: "10.00", currency: "BDT" },
      lineTotal: { amount: "20.00", currency: "BDT" },
    },
  ],
  pricing: {
    subtotal: { amount: "20.00", currency: "BDT" },
    total: { amount: "20.00", currency: "BDT" },
    currency: "BDT",
  },
  deliveryDetails: {
    address: {
      line1: "12 Green Road",
      city: "Dhaka",
      postalCode: "1207",
      country: "BD",
    },
    contact: { name: "Happy Shopper", phone: "+8801712345678" },
  },
  orderStatus: "pending",
  paymentStatus: "paid",
  createdAt: "2026-12-27T10:00:00.000Z",
  updatedAt: "2026-12-27T10:00:00.000Z",
}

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

test("fetchManagerOrders loads the store-scoped order list", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/orders/manager")
      assert.equal(init?.credentials, "include")
      return jsonResponse({ data: [orderPayload] })
    },
    async () => {
      const orders = await fetchManagerOrders()
      assert.equal(orders.length, 1)
      assert.equal(orders[0].customer.name, "Happy Shopper")
      assert.equal(orders[0].items[0].quantity, 2)
      assert.equal(orders[0].pricing.total.amount, "20.00")
    },
  )
})

test("fetchManagerOrder and updateManagerOrderStatus call the manager endpoints", async () => {
  await withMockFetch(
    (url) => {
      assert.equal(url, `http://localhost:4000/api/v1/orders/manager/${orderPayload.id}`)
      return jsonResponse({ data: orderPayload })
    },
    async () => {
      const order = await fetchManagerOrder(orderPayload.id)
      assert.equal(order.id, orderPayload.id)
    },
  )

  await withMockFetch(
    (url, init) => {
      assert.equal(
        url,
        `http://localhost:4000/api/v1/orders/manager/${orderPayload.id}/status`,
      )
      assert.equal(init?.method, "PATCH")
      assert.deepEqual(JSON.parse(String(init?.body)), {
        orderStatus: "processing",
      })
      return jsonResponse({
        data: { ...orderPayload, orderStatus: "processing" },
      })
    },
    async () => {
      const order = await updateManagerOrderStatus(
        orderPayload.id,
        "processing",
      )
      assert.equal(order.orderStatus, "processing")
    },
  )
})

test("manager order helpers surface API errors and invalid responses", async () => {
  await withMockFetch(
    () => jsonResponse({ error: { code: "FORBIDDEN", message: "Forbidden" } }, 403),
    async () => {
      await assert.rejects(
        fetchManagerOrders(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 403 &&
          error.code === "FORBIDDEN",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { id: "missing-fields" } }),
    async () => {
      await assert.rejects(
        fetchManagerOrder(orderPayload.id),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.code === "INVALID_RESPONSE",
      )
    },
  )
})
