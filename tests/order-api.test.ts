import assert from "node:assert/strict"
import test from "node:test"

import type { CartQuoteLine } from "../lib/cart-api.ts"
import {
  buildCreateOrderInput,
  createOrder,
  fetchCustomerOrders,
  fetchOrder,
  type CreateOrderInput,
} from "../lib/order-api.ts"

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

type RecordedRequest = {
  url: string
  method: string
  credentials?: RequestCredentials
  body: unknown
}

async function withMockFetch<T>(
  handler: (request: RecordedRequest) => Response,
  run: () => Promise<T>,
): Promise<{ result: T; requests: RecordedRequest[] }> {
  const originalFetch = globalThis.fetch
  const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
  const requests: RecordedRequest[] = []
  process.env.NEXT_PUBLIC_SERVER_URL = "http://localhost:5000"
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request: RecordedRequest = {
      url: String(input),
      method: init?.method ?? "GET",
      credentials: init?.credentials,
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

const productId = "676a12345678901234567892"
const orderId = "676a12345678901234567899"

const lines: CartQuoteLine[] = [
  {
    productId,
    name: "Fresh Organic Apples",
    unit: "kg",
    imageKey: null,
    quantity: 2,
    quotedUnitPrice: { amount: "250.00", currency: "BDT" },
    currentUnitPrice: { amount: "250.00", currency: "BDT" },
    changed: false,
    available: true,
    lineTotal: { amount: "500.00", currency: "BDT" },
  },
]

const expectedInput: CreateOrderInput = {
  items: [{ productId, quantity: 2 }],
  deliveryDetails: {
    address: {
      line1: "12 Green Road",
      city: "Dhaka",
      postalCode: "1207",
      country: "BD",
    },
    contact: {
      name: "Fresh Shopper",
      phone: "+8801712345678",
    },
  },
}

test("buildCreateOrderInput sends only product IDs, quantities and delivery details", () => {
  const formData = new FormData()
  formData.set("line1", "  12 Green Road  ")
  formData.set("line2", "  ")
  formData.set("city", "Dhaka")
  formData.set("region", "")
  formData.set("postalCode", "1207")
  formData.set("country", "bd")
  formData.set("contactName", " Fresh Shopper ")
  formData.set("contactPhone", "+8801712345678")
  formData.set("contactEmail", " ")
  formData.set("instructions", " Leave at the door ")

  assert.deepEqual(buildCreateOrderInput(formData, lines), {
    ...expectedInput,
    deliveryDetails: {
      ...expectedInput.deliveryDetails,
      instructions: "Leave at the door",
    },
  })
})

test("buildCreateOrderInput rejects missing delivery details, invalid country/phone, or empty cart", () => {
  function makeValidFormData(): FormData {
    const formData = new FormData()
    formData.set("line1", "12 Green Road")
    formData.set("city", "Dhaka")
    formData.set("postalCode", "1207")
    formData.set("country", "BD")
    formData.set("contactName", "Fresh Shopper")
    formData.set("contactPhone", "+8801712345678")
    return formData
  }

  assert.ok(buildCreateOrderInput(makeValidFormData(), lines))

  const missingAddress = makeValidFormData()
  missingAddress.delete("city")
  assert.equal(buildCreateOrderInput(missingAddress, lines), null)

  const badCountry = makeValidFormData()
  badCountry.set("country", "BGD")
  assert.equal(buildCreateOrderInput(badCountry, lines), null)

  const badPhone = makeValidFormData()
  badPhone.set("contactPhone", "123")
  assert.equal(buildCreateOrderInput(badPhone, lines), null)

  assert.equal(buildCreateOrderInput(makeValidFormData(), []), null)
})

test("createOrder posts to the Order API with credentials and returns the orderId", async () => {
  const { result, requests } = await withMockFetch(
    () =>
      jsonResponse(
        {
          data: {
            id: orderId,
            orderStatus: "pending",
            paymentStatus: "unpaid",
          },
        },
        201,
      ),
    () => createOrder(expectedInput),
  )

  assert.deepEqual(result, { id: orderId })
  assert.deepEqual(requests, [
    {
      url: "http://localhost:5000/api/v1/orders",
      method: "POST",
      credentials: "include",
      body: expectedInput,
    },
  ])
})

test("createOrder surfaces server errors and rejects responses without an orderId", async () => {
  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "INSUFFICIENT_STOCK", message: "Requested quantity exceeds available stock." } },
        422,
      ),
    async () => {
      await assert.rejects(
        () => createOrder(expectedInput),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "Requested quantity exceeds available stock.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { orderStatus: "pending" } }, 201),
    async () => {
      await assert.rejects(
        () => createOrder(expectedInput),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "The server did not return an order ID.",
      )
    },
  )
})

const rawOrder = {
  id: orderId,
  userId: "customer-1",
  customer: { userId: "customer-1", name: "Fresh Shopper", email: "shopper@example.com" },
  storeId: "676a12345678901234567891",
  items: [
    {
      productId,
      name: "Fresh Organic Apples",
      unit: "kg",
      imageKey: null,
      quantity: 2,
      unitPrice: { amount: "250.00", currency: "BDT" },
      lineTotal: { amount: "500.00", currency: "BDT" },
    },
  ],
  pricing: {
    subtotal: { amount: "500.00", currency: "BDT" },
    total: { amount: "500.00", currency: "BDT" },
    currency: "BDT",
  },
  deliveryDetails: expectedInput.deliveryDetails,
  orderStatus: "pending",
  paymentStatus: "unpaid",
  createdAt: "2026-12-25T10:00:00.000Z",
  updatedAt: "2026-12-25T10:00:00.000Z",
}

test("fetchCustomerOrders loads the authenticated customer's orders from the Order API", async () => {
  const { result, requests } = await withMockFetch(
    () => jsonResponse({ data: [rawOrder, { ...rawOrder, id: "676a12345678901234567898" }] }),
    () => fetchCustomerOrders(),
  )

  assert.equal(result.length, 2)
  assert.equal(result[0]?.id, orderId)
  assert.equal(result[0]?.items[0]?.quantity, 2)
  assert.equal(result[0]?.pricing.total.amount, "500.00")
  assert.equal(result[0]?.createdAt, "2026-12-25T10:00:00.000Z")
  assert.deepEqual(requests, [
    {
      url: "http://localhost:5000/api/v1/orders",
      method: "GET",
      credentials: "include",
      body: null,
    },
  ])
})

test("fetchCustomerOrders handles empty lists, API errors, and invalid responses", async () => {
  const empty = await withMockFetch(() => jsonResponse({ data: [] }), () =>
    fetchCustomerOrders(),
  )
  assert.deepEqual(empty.result, [])

  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
        401,
      ),
    async () => {
      await assert.rejects(
        () => fetchCustomerOrders(),
        (error: unknown) =>
          error instanceof Error && error.message === "Authentication required.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { id: orderId } }, 200),
    async () => {
      await assert.rejects(
        () => fetchCustomerOrders(),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "The server returned an invalid order list.",
      )
    },
  )
})

test("fetchOrder loads order details and total from the Order API by orderId", async () => {
  const { result, requests } = await withMockFetch(
    () => jsonResponse({ data: rawOrder }),
    () => fetchOrder(orderId),
  )

  assert.equal(result.id, orderId)
  assert.equal(result.pricing.total.amount, "500.00")
  assert.equal(result.pricing.total.currency, "BDT")
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0]?.lineTotal.amount, "500.00")
  assert.equal(result.paymentStatus, "unpaid")
  assert.deepEqual(requests, [
    {
      url: `http://localhost:5000/api/v1/orders/${orderId}`,
      method: "GET",
      credentials: "include",
      body: null,
    },
  ])
})

test("fetchOrder surfaces API errors and rejects invalid order responses", async () => {
  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "FORBIDDEN", message: "You do not have access to this order." } },
        403,
      ),
    async () => {
      await assert.rejects(
        () => fetchOrder(orderId),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "You do not have access to this order.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { id: orderId } }, 200),
    async () => {
      await assert.rejects(
        () => fetchOrder(orderId),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "The server returned an invalid order.",
      )
    },
  )
})
