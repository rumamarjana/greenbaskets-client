import { CATEGORY_IMAGE_FALLBACK } from "./category-image.ts"
import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export type ShopProduct = {
  id: string
  name: string
  description: string
  categoryId: string | null
  storeId: string
  imageKey: string | null
  imageKeys: string[]
  price: string
  compareAtPrice: string
  currency: string
  unit: string
  tags: string[]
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
  const compareAtPrice = asRecord(record.compareAtPrice)
  const imageKeys = Array.isArray(record.imageKeys)
    ? record.imageKeys.filter((key): key is string => typeof key === "string" && key.trim().length > 0)
    : []
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0)
    : []

  return {
    id,
    name,
    description: asString(record.description),
    categoryId: record.categoryId ? String(record.categoryId) : null,
    storeId: record.storeId ? String(record.storeId) : "",
    imageKey: imageKeys[0] ?? null,
    imageKeys,
    price: toPrice(price?.amount),
    compareAtPrice: toPrice(compareAtPrice?.amount),
    currency: asString(price?.currency),
    unit: asString(record.unit),
    tags,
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

export async function fetchShopProductById(productId: string): Promise<ShopProduct | null> {
  const data = await requestJson(`/products/${encodeURIComponent(productId)}`)
  return toShopProduct(data)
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

export function formatProductDiscount(
  product: Pick<ShopProduct, "price" | "compareAtPrice">,
): string | null {
  const price = Number(product.price)
  const compareAt = Number(product.compareAtPrice)
  if (!Number.isFinite(price) || !Number.isFinite(compareAt) || compareAt <= price || price <= 0) {
    return null
  }
  return `${Math.round(((compareAt - price) / compareAt) * 100)}% OFF`
}

export function resolveProductFallbackSrc(name: string): string {
  const normalized = name.toLowerCase()
  if (normalized.includes("apple")) return "/products/apple.svg"
  if (normalized.includes("tomato")) return "/products/tomato.svg"
  if (normalized.includes("potato")) return "/products/potato.svg"
  if (normalized.includes("carrot")) return "/products/carrot.svg"
  if (normalized.includes("banana")) return "/products/banana.svg"
  return CATEGORY_IMAGE_FALLBACK
}
