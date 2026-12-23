import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export type CartMoney = {
  amount: string
  currency: string
}

export type CartQuoteLine = {
  productId: string
  name: string
  unit: string
  imageKey: string | null
  quantity: number
  quotedUnitPrice: CartMoney
  currentUnitPrice: CartMoney
  changed: boolean
  available: boolean
  lineTotal: CartMoney
}

export type CartQuote = {
  currency: string
  lines: CartQuoteLine[]
  subtotal: CartMoney
  deliveryFee: CartMoney
  tax: CartMoney
  discount: CartMoney
  total: CartMoney
  hasChanges: boolean
}

export type CartStoredItem = {
  productId: string
  quantity: number
  addedAt: string
  quotedUnitPrice: string
  quotedAt: string
}

export type Cart = {
  id: string
  userId: string
  storeId: string
  currency: string
  items: CartStoredItem[]
  status: "active" | "converted" | "abandoned"
  subtotal: string
  quote: CartQuote
  createdAt: string
  updatedAt: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asPositiveInt(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : 0
}

function toMoney(value: unknown, currency = ""): CartMoney {
  const record = asRecord(value)
  return {
    amount: asString(record?.amount),
    currency: asString(record?.currency) || currency,
  }
}

function toQuoteLine(value: unknown, currency: string): CartQuoteLine | null {
  const record = asRecord(value)
  const productId = asString(record?.productId)
  const quantity = asPositiveInt(record?.quantity)
  if (!record || !productId || quantity <= 0) {
    return null
  }
  return {
    productId,
    name: asString(record.name),
    unit: asString(record.unit),
    imageKey: typeof record.imageKey === "string" ? record.imageKey : null,
    quantity,
    quotedUnitPrice: toMoney(record.quotedUnitPrice, currency),
    currentUnitPrice: toMoney(record.currentUnitPrice, currency),
    changed: record.changed === true,
    available: record.available !== false,
    lineTotal: toMoney(record.lineTotal, currency),
  }
}

function toQuote(value: unknown): CartQuote | null {
  const record = asRecord(value)
  if (!record || !Array.isArray(record.lines)) {
    return null
  }
  const currency = asString(record.currency)
  const lines = record.lines
    .map((line) => toQuoteLine(line, currency))
    .filter((line): line is CartQuoteLine => line !== null)
  return {
    currency,
    lines,
    subtotal: toMoney(record.subtotal, currency),
    deliveryFee: toMoney(record.deliveryFee, currency),
    tax: toMoney(record.tax, currency),
    discount: toMoney(record.discount, currency),
    total: toMoney(record.total, currency),
    hasChanges: record.hasChanges === true,
  }
}

function toStoredItem(value: unknown): CartStoredItem | null {
  const record = asRecord(value)
  const productId = asString(record?.productId)
  const quantity = asPositiveInt(record?.quantity)
  if (!record || !productId || quantity <= 0) {
    return null
  }
  return {
    productId,
    quantity,
    addedAt: asString(record.addedAt),
    quotedUnitPrice: asString(record.quotedUnitPrice),
    quotedAt: asString(record.quotedAt),
  }
}

function toCart(value: unknown): Cart | null {
  const record = asRecord(value)
  const quote = toQuote(record?.quote)
  const id = asString(record?.id)
  const currency = asString(record?.currency)
  if (!record || !id || !quote || !Array.isArray(record.items)) {
    return null
  }
  return {
    id,
    userId: asString(record.userId),
    storeId: asString(record.storeId),
    currency,
    items: record.items
      .map(toStoredItem)
      .filter((item): item is CartStoredItem => item !== null),
    status:
      record.status === "converted" || record.status === "abandoned"
        ? record.status
        : "active",
    subtotal: asString(record.subtotal) || quote.subtotal.amount,
    quote,
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

export function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

function isCartNotFound(cause: unknown): boolean {
  return (
    cause instanceof DashboardApiError &&
    cause.status === 404 &&
    cause.code === "CART_NOT_FOUND"
  )
}

function parseCartOrThrow(value: unknown): Cart {
  const cart = toCart(value)
  if (!cart) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid cart.",
    )
  }
  return cart
}

export async function fetchCart(): Promise<Cart | null> {
  try {
    return parseCartOrThrow(await requestJson("/cart"))
  } catch (cause) {
    if (isCartNotFound(cause)) {
      return null
    }
    throw cause
  }
}

export async function fetchCartQuote(): Promise<CartQuote | null> {
  try {
    const quote = toQuote(await requestJson("/cart/quote"))
    if (!quote) {
      throw new DashboardApiError(
        0,
        "INVALID_RESPONSE",
        "The server returned an invalid cart quote.",
      )
    }
    return quote
  } catch (cause) {
    if (isCartNotFound(cause)) {
      return null
    }
    throw cause
  }
}

export async function addCartItem(
  productId: string,
  quantity: number,
): Promise<Cart> {
  return parseCartOrThrow(
    await requestJson("/cart/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ productId, quantity }),
    }),
  )
}

export async function updateCartItem(
  productId: string,
  quantity: number,
): Promise<Cart> {
  return parseCartOrThrow(
    await requestJson(`/cart/items/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ quantity }),
    }),
  )
}

export async function removeCartItem(productId: string): Promise<Cart> {
  return parseCartOrThrow(
    await requestJson(`/cart/items/${encodeURIComponent(productId)}`, {
      method: "DELETE",
    }),
  )
}

export async function clearCart(): Promise<void> {
  await requestJson("/cart", { method: "DELETE" })
}

export function formatCartMoney(
  money: CartMoney | string,
  fallbackCurrency = "",
): string {
  if (typeof money === "string") {
    return fallbackCurrency ? `${money} ${fallbackCurrency}`.trim() : money
  }
  return money.amount
    ? `${money.amount} ${money.currency || fallbackCurrency}`.trim()
    : ""
}
