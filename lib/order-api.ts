import type { CartQuoteLine } from "./cart-api.ts"
import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export type OrderAddressInput = {
  line1: string
  line2?: string
  city: string
  region?: string
  postalCode: string
  country: string
}

export type OrderContactInput = {
  name: string
  phone: string
  email?: string
}

export type OrderDeliveryDetailsInput = {
  address: OrderAddressInput
  contact: OrderContactInput
  instructions?: string
}

export type CreateOrderInput = {
  items: { productId: string; quantity: number }[]
  deliveryDetails: OrderDeliveryDetailsInput
}

export type CreatedOrder = {
  id: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readField(formData: FormData, name: string): string | undefined {
  const value = formData.get(name)
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

/**
 * Builds the strict `POST /api/v1/orders` payload from checkout form fields and
 * the cart's product IDs/quantities. Prices, statuses, and identity are never
 * sent from the client.
 */
export function buildCreateOrderInput(
  formData: FormData,
  lines: readonly CartQuoteLine[],
): CreateOrderInput | null {
  const line1 = readField(formData, "line1")
  const line2 = readField(formData, "line2")
  const city = readField(formData, "city")
  const region = readField(formData, "region")
  const postalCode = readField(formData, "postalCode")
  const country = readField(formData, "country")
  const name = readField(formData, "contactName")
  const phone = readField(formData, "contactPhone")
  const email = readField(formData, "contactEmail")
  const instructions = readField(formData, "instructions")

  if (!line1 || !city || !postalCode || !country || !name || !phone) {
    return null
  }
  if (!/^[A-Za-z]{2}$/.test(country)) {
    return null
  }
  const phoneDigits = phone.replace(/\D/g, "")
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return null
  }

  const items = lines.map((line) => ({
    productId: line.productId,
    quantity: line.quantity,
  }))
  if (
    items.length === 0 ||
    items.some(
      (item) =>
        !item.productId ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1,
    )
  ) {
    return null
  }

  return {
    items,
    deliveryDetails: {
      address: {
        line1,
        ...(line2 ? { line2 } : {}),
        city,
        ...(region ? { region } : {}),
        postalCode,
        country: country.toUpperCase(),
      },
      contact: {
        name,
        phone,
        ...(email ? { email } : {}),
      },
      ...(instructions ? { instructions } : {}),
    },
  }
}

/** Calls the existing Order API, which persists to MongoDB and returns the order ID. */
export async function createOrder(
  input: CreateOrderInput,
): Promise<CreatedOrder> {
  const data = asRecord(
    await requestJson("/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  )
  const id = typeof data?.id === "string" ? data.id.trim() : ""
  if (!id) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server did not return an order ID.",
    )
  }
  return { id }
}
