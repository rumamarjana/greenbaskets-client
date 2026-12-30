import assert from "node:assert/strict"
import test from "node:test"

import {
  fetchAdminTransactions,
  formatTransactionDate,
  transactionStatusLabel,
  transactionStatusTone,
  type AdminTransaction,
  type TransactionPage,
} from "../lib/transaction-api.ts"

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

const rawTransaction = {
  id: "507f1f77bcf86cd799439071",
  transactionId: "pi_synthetic_0001",
  orderId: "507f1f77bcf86cd799439061",
  customer: "Fatemah Aster",
  customerEmail: "fatemah@example.com",
  amount: "13.76",
  currency: "BDT",
  paymentMethod: "SSLCommerz",
  status: "succeeded",
  createdAt: "2026-12-18T10:17:00.000Z",
}

const rawPage = {
  items: [rawTransaction],
  pagination: {
    page: 1,
    limit: 10,
    totalItems: 25,
    totalPages: 3,
    hasNext: true,
    hasPrevious: false,
  },
}

const expectedTransaction: AdminTransaction = rawTransaction
const expectedPage: TransactionPage = rawPage

test("fetchAdminTransactions requests the documented endpoint and normalizes the payload", async () => {
  const { result, requests } = await withMockFetch(
    () => jsonResponse({ data: rawPage }),
    () => fetchAdminTransactions({ q: "pi_synthetic", status: "succeeded", page: 2, limit: 20 }),
  )
  assert.deepEqual(requests, [
    {
      url: "http://localhost:4000/api/v1/admin/transactions?q=pi_synthetic&status=succeeded&page=2&limit=20",
      method: "GET",
      body: null,
    },
  ])
  assert.deepEqual(result, expectedPage)
  assert.deepEqual(result.items[0], expectedTransaction)
  assert.equal(result.items[0]?.transactionId, "pi_synthetic_0001")
})

test("fetchAdminTransactions omits filters when unset and clamps pagination", async () => {
  const { requests } = await withMockFetch(
    () => jsonResponse({ data: rawPage }),
    () => fetchAdminTransactions({ status: "all", page: 0, limit: 500 }),
  )
  assert.deepEqual(requests, [
    {
      url: "http://localhost:4000/api/v1/admin/transactions?page=1&limit=100",
      method: "GET",
      body: null,
    },
  ])
})

test("fetchAdminTransactions surfaces API errors and rejects malformed payloads", async () => {
  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "FORBIDDEN", message: "Admin access required." } },
        403,
      ),
    async () => {
      await assert.rejects(
        () => fetchAdminTransactions(),
        (error: unknown) =>
          error instanceof Error && error.message === "Admin access required.",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { items: "not-an-array" } }),
    async () => {
      await assert.rejects(
        () => fetchAdminTransactions(),
        (error: unknown) =>
          error instanceof Error &&
          error.message === "The server returned an invalid transactions response.",
      )
    },
  )
})

test("transaction status labels, tones, and date formatting are stable", () => {
  assert.equal(transactionStatusLabel("succeeded"), "Success")
  assert.equal(transactionStatusLabel("requires_payment"), "Pending")
  assert.equal(transactionStatusLabel("failed"), "Failed")
  assert.equal(transactionStatusLabel("partially_refunded"), "Refunded")
  assert.equal(
    transactionStatusTone("succeeded"),
    "bg-[#e6f7eb] text-[#15803d]",
  )
  assert.equal(
    transactionStatusTone("failed"),
    "bg-[#feecec] text-[#dc2626]",
  )
  assert.equal(
    formatTransactionDate("2026-12-18T10:17:00.000Z"),
    "Dec 18, 2026, 10:17 AM",
  )
  assert.equal(formatTransactionDate(""), "—")
})
