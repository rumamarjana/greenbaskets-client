import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export type ShopProduct = {
  id: string
  name: string
  description: string
  categoryId: string | null
  imageKey: string | null
  price: string
  currency: string
  unit: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function toPrice(value: unknown): string {
  if (typeof value === "string") {
    return value
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toFixed(2)
  }
  const record = asRecord(value)
  return record ? asString(record.$numberDecimal) : ""
}

function toShopProduct(value: unknown): ShopProduct | null {
  const record = asRecord(value)
  const id = asString(record?._id)
  const name = asString(record?.name)
  if (!record || !id || !name) {
    return null
  }
  if (record.deletedAt || (record.status !== undefined && record.status !== "active")) {
    return null
  }
  const price = asRecord(record.price)
  const imageKeys = Array.isArray(record.imageKeys) ? record.imageKeys : []
  const firstImage = imageKeys.find((key) => typeof key === "string" && key.trim())

  return {
    id,
    name,
    description: asString(record.description),
    categoryId: record.categoryId ? String(record.categoryId) : null,
    imageKey: typeof firstImage === "string" ? firstImage : null,
    price: toPrice(price?.amount),
    currency: asString(price?.currency),
    unit: asString(record.unit),
  }
}

export async function fetchShopProducts(): Promise<ShopProduct[]> {
  const data = await requestJson("/products")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid product list.",
    )
  }
  return data
    .map(toShopProduct)
    .filter((product): product is ShopProduct => product !== null)
}

export function filterActiveProductsByCategory(
  products: readonly ShopProduct[],
  categoryId: string | null | undefined,
): ShopProduct[] {
  if (!categoryId) {
    return [...products]
  }
  return products.filter((product) => product.categoryId === categoryId)
}

export function formatProductAmount(
  product: Pick<ShopProduct, "price" | "currency">,
): string {
  return product.price
    ? `${product.price} ${product.currency}`.trim()
    : "Price on request"
}

export function formatProductPrice(
  product: Pick<ShopProduct, "price" | "currency" | "unit">,
): string {
  const amount = formatProductAmount(product)
  return product.unit ? `${amount} / ${product.unit}` : amount
}
