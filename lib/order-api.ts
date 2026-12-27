import type { CartQuoteLine } from "./cart-api.ts"
import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export { DashboardApiError }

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

export type OrderMoney = {
  amount: string
  currency: string
}

export type OrderItem = {
  productId: string
  name: string
  unit: string
  imageKey: string | null
  quantity: number
  unitPrice: OrderMoney
  lineTotal: OrderMoney
}

export type OrderRecord = {
  id: string
  userId: string
  customer: {
    userId: string
    name: string
    email: string
  }
  storeId: string
  items: OrderItem[]
  pricing: {
    subtotal: OrderMoney
    total: OrderMoney
    currency: string
  }
  deliveryDetails: OrderDeliveryDetailsInput
  orderStatus: string
  paymentStatus: string
  createdAt: string
  updatedAt: string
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

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function toOrderMoney(value: unknown, currency: string): OrderMoney {
  const record = asRecord(value)
  return {
    amount: asString(record?.amount),
    currency: asString(record?.currency) || currency,
  }
}

function toOrderItem(value: unknown, currency: string): OrderItem | null {
  const record = asRecord(value)
  const productId = asString(record?.productId)
  const quantity = record?.quantity
  if (
    !record ||
    !productId ||
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return null
  }
  return {
    productId,
    name: asString(record.name),
    unit: asString(record.unit),
    imageKey: typeof record.imageKey === "string" ? record.imageKey : null,
    quantity,
    unitPrice: toOrderMoney(record.unitPrice, currency),
    lineTotal: toOrderMoney(record.lineTotal, currency),
  }
}

function toOrderRecord(value: unknown): OrderRecord | null {
  const record = asRecord(value)
  const pricing = asRecord(record?.pricing)
  const customer = asRecord(record?.customer)
  const delivery = asRecord(record?.deliveryDetails)
  const address = asRecord(delivery?.address)
  const contact = asRecord(delivery?.contact)
  const id = asString(record?.id)
  const currency = asString(pricing?.currency)
  if (!record || !id || !currency || !Array.isArray(record.items)) {
    return null
  }
  const items = record.items
    .map((item) => toOrderItem(item, currency))
    .filter((item): item is OrderItem => item !== null)
  if (items.length === 0 || !address || !contact) {
    return null
  }

  return {
    id,
    userId: asString(record.userId),
    customer: {
      userId: asString(customer?.userId),
      name: asString(customer?.name),
      email: asString(customer?.email),
    },
    storeId: asString(record.storeId),
    items,
    pricing: {
      subtotal: toOrderMoney(pricing?.subtotal, currency),
      total: toOrderMoney(pricing?.total, currency),
      currency,
    },
    deliveryDetails: {
      address: {
        line1: asString(address.line1),
        ...(asString(address.line2) ? { line2: asString(address.line2) } : {}),
        city: asString(address.city),
        ...(asString(address.region) ? { region: asString(address.region) } : {}),
        postalCode: asString(address.postalCode),
        country: asString(address.country),
      },
      contact: {
        name: asString(contact.name),
        phone: asString(contact.phone),
        ...(asString(contact.email) ? { email: asString(contact.email) } : {}),
      },
      ...(asString(delivery?.instructions)
        ? { instructions: asString(delivery?.instructions) }
        : {}),
    },
    orderStatus: asString(record.orderStatus),
    paymentStatus: asString(record.paymentStatus),
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

/** Fetches all orders belonging to the authenticated customer. */
export async function fetchCustomerOrders(): Promise<OrderRecord[]> {
  const data = await requestJson("/orders")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid order list.",
    )
  }
  return data
    .map(toOrderRecord)
    .filter((order): order is OrderRecord => order !== null)
}

/** Fetches an order by ID from the existing Order API for review. */
export async function fetchOrder(orderId: string): Promise<OrderRecord> {
  const data = await requestJson(
    `/orders/${encodeURIComponent(orderId)}`,
  )
  const order = toOrderRecord(data)
  if (!order) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid order.",
    )
  }
  return order
}

export const MANAGER_ORDER_STATUSES = [
  "pending",
  "processing",
  "ready_for_delivery",
  "delivered",
  "cancelled",
] as const
export type ManagerOrderStatus = (typeof MANAGER_ORDER_STATUSES)[number]

/** Fetches all orders for the authenticated manager's assigned store. */
export async function fetchManagerOrders(): Promise<OrderRecord[]> {
  const data = await requestJson("/orders/manager")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store order list.",
    )
  }
  return data
    .map(toOrderRecord)
    .filter((order): order is OrderRecord => order !== null)
}

/** Fetches a single order owned by the authenticated manager's assigned store. */
export async function fetchManagerOrder(orderId: string): Promise<OrderRecord> {
  const data = await requestJson(
    `/orders/manager/${encodeURIComponent(orderId)}`,
  )
  const order = toOrderRecord(data)
  if (!order) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store order.",
    )
  }
  return order
}

/** Updates the status of an order owned by the authenticated manager's store. */
export async function updateManagerOrderStatus(
  orderId: string,
  orderStatus: ManagerOrderStatus,
): Promise<OrderRecord> {
  const data = await requestJson(
    `/orders/manager/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderStatus }),
    },
  )
  const order = toOrderRecord(data)
  if (!order) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid updated order.",
    )
  }
  return order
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
