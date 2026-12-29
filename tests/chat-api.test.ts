import assert from "node:assert/strict"
import test from "node:test"

import { DashboardApiError, sendGeneralChatMessage } from "../lib/chat-api.ts"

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

test("sendGeneralChatMessage POSTs the trimmed message and returns the reply", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const reply = await withMockFetch(
    (url, init) => {
      calls.push({ url, init })
      return jsonResponse({ message: "  Try organic bananas today.  " })
    },
    () => sendGeneralChatMessage("  Any fruit deals?  "),
  )

  assert.equal(reply, "Try organic bananas today.")
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, "http://localhost:4000/api/v1/chats/general")
  assert.equal(calls[0].init?.method, "POST")
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
    message: "Any fruit deals?",
  })
})

test("sendGeneralChatMessage rejects empty input without calling the server", async () => {
  let called = false
  await assert.rejects(
    withMockFetch(
      () => {
        called = true
        return jsonResponse({ message: "unexpected" })
      },
      () => sendGeneralChatMessage("   "),
    ),
    (error: unknown) => {
      assert.ok(error instanceof DashboardApiError)
      assert.equal(error.code, "VALIDATION_ERROR")
      return true
    },
  )
  assert.equal(called, false)
})

test("sendGeneralChatMessage surfaces API error messages and codes", async () => {
  await assert.rejects(
    withMockFetch(
      () =>
        jsonResponse(
          { error: { code: "AI_PROVIDER_ERROR", message: "Assistant unavailable." } },
          502,
        ),
      () => sendGeneralChatMessage("hello"),
    ),
    (error: unknown) => {
      assert.ok(error instanceof DashboardApiError)
      assert.equal(error.status, 502)
      assert.equal(error.code, "AI_PROVIDER_ERROR")
      assert.equal(error.message, "Assistant unavailable.")
      return true
    },
  )
})

test("sendGeneralChatMessage rejects invalid or empty response payloads", async () => {
  for (const body of [{}, { message: 123 }, { message: "   " }]) {
    await assert.rejects(
      withMockFetch(() => jsonResponse(body), () => sendGeneralChatMessage("hello")),
      (error: unknown) => {
        assert.ok(error instanceof DashboardApiError)
        assert.equal(error.code, "INVALID_RESPONSE")
        return true
      },
    )
  }
})
