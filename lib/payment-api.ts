import { DashboardApiError, requestPayload } from "./dashboard-api.ts"

/** Calls the existing server-side payment initialization endpoint with the order ID. */
export async function initPayment(orderId: string): Promise<string> {
  const payload = await requestPayload(
    `/payments/init?orderId=${encodeURIComponent(orderId)}`,
  )
  const url = typeof payload?.url === "string" ? payload.url.trim() : ""
  if (!/^https?:\/\//i.test(url)) {
    const gatewayResult = payload?.res
    const reason =
      typeof gatewayResult === "object" &&
      gatewayResult !== null &&
      typeof (gatewayResult as { failedreason?: unknown }).failedreason === "string"
        ? (gatewayResult as { failedreason: string }).failedreason
        : ""
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      reason || "The server did not return a valid payment URL.",
    )
  }
  return url
}
