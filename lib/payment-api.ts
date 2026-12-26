import { DashboardApiError, requestPayload } from "./dashboard-api.ts"
import type { OrderDeliveryDetailsInput } from "./order-api.ts"

export type PaymentInitInput = {
  orderId: string
  items: { productId: string; quantity: number }[]
  deliveryDetails: OrderDeliveryDetailsInput
}

/** Calls the existing server-side payment initialization endpoint with order context. */
export async function initPayment(input: PaymentInitInput): Promise<string> {
  const payload = await requestPayload("/payments/init", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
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
