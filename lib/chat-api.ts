import { DashboardApiError, requestPayload } from "./dashboard-api.ts"

export { DashboardApiError }

export async function sendGeneralChatMessage(message: string): Promise<string> {
  const trimmed = message.trim()
  if (!trimmed) {
    throw new DashboardApiError(
      0,
      "VALIDATION_ERROR",
      "Enter a message before sending.",
    )
  }

  const payload = await requestPayload("/chats/general", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: trimmed }),
  })

  const reply = typeof payload?.message === "string" ? payload.message.trim() : ""
  if (!reply) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The assistant returned an empty response.",
    )
  }

  return reply
}
