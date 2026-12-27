import assert from "node:assert/strict"
import test from "node:test"

import {
  DashboardApiError,
  fetchOwnProfile,
  updateOwnProfile,
  validateProfileInput,
} from "../lib/profile-api.ts"

const profilePayload = {
  id: "507f1f77bcf86cd799439001",
  name: "Alex Rivera",
  email: "alex@example.com",
  photoUrl: "https://example.com/alex.png",
  role: "STORE_MANAGER",
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  roleDetails: {
    roleLabel: "Store Manager",
    dashboardPath: "/dashboard/store-manager",
    store: { id: "507f1f77bcf86cd799439011", name: "Green Valley", status: "active" },
  },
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

test("validateProfileInput checks name, email, and image URL", () => {
  assert.equal(
    validateProfileInput({
      name: "Alex Green",
      email: "alex@example.com",
      photoUrl: "https://example.com/avatar.png",
    }),
    null,
  )
  assert.equal(validateProfileInput({ photoUrl: null }), null)
  assert.match(validateProfileInput({ name: "   " }) ?? "", /Name must/)
  assert.match(validateProfileInput({ email: "invalid" }) ?? "", /valid email/)
  assert.match(
    validateProfileInput({ photoUrl: "javascript:alert(1)" }) ?? "",
    /http:\/\/ or https:\/\//,
  )
})

test("fetchOwnProfile loads the role-specific profile payload", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/auth/me")
      assert.equal(init?.credentials, "include")
      return jsonResponse({ data: profilePayload })
    },
    async () => {
      const profile = await fetchOwnProfile()
      assert.equal(profile.role, "STORE_MANAGER")
      assert.equal(profile.roleDetails.store?.name, "Green Valley")
      assert.equal(profile.photoUrl, "https://example.com/alex.png")
    },
  )
})

test("updateOwnProfile sends safe fields and surfaces API errors", async () => {
  await withMockFetch(
    (url, init) => {
      assert.equal(url, "http://localhost:4000/api/v1/auth/me")
      assert.equal(init?.method, "PATCH")
      assert.deepEqual(JSON.parse(String(init?.body)), {
        name: "Alex Green",
        email: "alex@example.com",
        photoUrl: null,
      })
      return jsonResponse({
        data: { ...profilePayload, name: "Alex Green", photoUrl: null },
      })
    },
    async () => {
      const profile = await updateOwnProfile({
        name: "Alex Green",
        email: "alex@example.com",
        photoUrl: null,
      })
      assert.equal(profile.name, "Alex Green")
      assert.equal(profile.photoUrl, null)
    },
  )

  await assert.rejects(
    updateOwnProfile({ photoUrl: "ftp://example.com/a.png" }),
    (error: unknown) =>
      error instanceof DashboardApiError &&
      error.code === "VALIDATION_ERROR",
  )

  await withMockFetch(
    () =>
      jsonResponse(
        { error: { code: "EMAIL_IN_USE", message: "Email already in use." } },
        409,
      ),
    async () => {
      await assert.rejects(
        updateOwnProfile({ email: "taken@example.com" }),
        (error: unknown) =>
          error instanceof DashboardApiError &&
          error.status === 409 &&
          error.code === "EMAIL_IN_USE",
      )
    },
  )
})
