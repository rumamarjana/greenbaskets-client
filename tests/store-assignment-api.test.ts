import assert from "node:assert/strict"
import test from "node:test"

import {
  assignManagerStore,
  DashboardApiError,
  fetchAssignableStores,
  fetchStoreManagers,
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

test("fetchAssignableStores parses store options and rejects invalid payloads", async () => {
  await withMockFetch(
    (url) => {
      assert.equal(url, "http://localhost:4000/api/v1/auth/stores")
      return jsonResponse({
        data: [
          { id: "store-1", name: "Fresh Mart", status: "active" },
          { id: "store-2", name: "Daily Grocery" },
        ],
      })
    },
    async () => {
      const stores = await fetchAssignableStores()
      assert.deepEqual(stores, [
        { id: "store-1", name: "Fresh Mart", status: "active" },
        { id: "store-2", name: "Daily Grocery", status: null },
      ])
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: [{ id: "store-1" }] }),
    async () => {
      await assert.rejects(
        () => fetchAssignableStores(),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.code === "INVALID_RESPONSE",
      )
    },
  )
})

test("fetchStoreManagers preserves assignedStoreId from the server", async () => {
  await withMockFetch(
    () =>
      jsonResponse({
        data: [
          {
            id: "manager-1",
            name: "Manager One",
            email: "manager@example.com",
            role: "STORE_MANAGER",
            isActive: true,
            createdAt: "2026-01-01T00:00:00.000Z",
            assignedStoreId: "507f1f77bcf86cd799439011",
          },
        ],
      }),
    async () => {
      const managers = await fetchStoreManagers()
      assert.equal(managers.length, 1)
      assert.equal(managers[0]?.assignedStoreId, "507f1f77bcf86cd799439011")
    },
  )
})

test("assignManagerStore sends only storeId and parses the assignment response", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(
        url,
        "http://localhost:4000/api/v1/auth/users/manager-1/store",
      )
      assert.equal(init?.method, "PATCH")
      assert.deepEqual(JSON.parse(String(init?.body)), {
        storeId: "507f1f77bcf86cd799439011",
      })
      return jsonResponse({
        data: {
          userId: "manager-1",
          name: "Manager One",
          assignedStoreId: "507f1f77bcf86cd799439011",
          assignedStoreName: "Fresh Mart",
        },
      })
    },
    async () => {
      const assignment = await assignManagerStore(
        "manager-1",
        "507f1f77bcf86cd799439011",
      )
      assert.equal(assignment.assignedStoreId, "507f1f77bcf86cd799439011")
      assert.equal(assignment.assignedStoreName, "Fresh Mart")
    },
  )
})

test("assignManagerStore surfaces server errors and invalid responses", async () => {
  await withMockFetch(
    () =>
      jsonResponse(
        {
          error: {
            code: "STORE_ALREADY_ASSIGNED",
            message: "Another Store Manager is already assigned to this store.",
          },
        },
        409,
      ),
    async () => {
      await assert.rejects(
        () => assignManagerStore("manager-1", "507f1f77bcf86cd799439011"),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 409 &&
          error.code === "STORE_ALREADY_ASSIGNED",
      )
    },
  )

  await withMockFetch(
    () => jsonResponse({ data: { name: "Manager One" } }),
    async () => {
      await assert.rejects(
        () => assignManagerStore("manager-1", null),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.code === "INVALID_RESPONSE",
      )
    },
  )
})
