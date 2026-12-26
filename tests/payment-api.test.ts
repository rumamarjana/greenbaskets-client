import assert from "node:assert/strict"
import test from "node:test"

import { initPayment, type PaymentInitInput } from "../lib/payment-api.ts"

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

const orderId = "676a12345678901234567899"
const gatewayUrl = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"
const input: PaymentInitInput = {
  orderId,
  items: [{ productId: "676a12345678901234567892", quantity: 2 }],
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

test("initPayment POSTs order context to payment/init and returns the gateway URL", async () => {
  const { result, requests } = await withMockFetch(
    () => jsonResponse({ success: true, url: gatewayUrl, res: { status: "VALID" } }),
    () => initPayment(input),
  )

  assert.equal(result, gatewayUrl)
  assert.deepEqual(requests, [
    {
      url: "http://localhost:5000/api/v1/payments/init",
      method: "POST",
      credentials: "include",
      body: input,
    },
  ])
})

test("initPayment surfaces server errors and rejects responses without a payment URL", async () => {
  await withMockFetch(
    () => jsonResponse({ error: { code: "REQUEST_FAILED", message: "Payment init failed." } }, 500),
    async () => {
      await assert.rejects(
        () => initPayment(input),
        (error: unknown) =>
          error instanceof Error && error.message === "Payment init failed.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ success: false }),
    async () => {
      await assert.rejects(
        () => initPayment(input),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "The server did not return a valid payment URL.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ success: true, res: { failedreason: "Duplicate tran_id found" } }),
    async () => {
      await assert.rejects(
        () => initPayment(input),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "Duplicate tran_id found",
      )
    },
  )
})
