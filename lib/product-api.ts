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
  storeName?: string
  categoryName?: string
  isAvailable?: boolean
}

export type ManagedProduct = ShopProduct & {
  stock: number
}

export type ManagedProductUpdate = {
  name: string
  categoryId: string
  description: string | null
  imageKey: string
  price: string
  compareAtPrice: string | null
}

export type ManagedProductCreate = {
  name: string
  description: string
  categoryId: string
  imageKey: string
  price: string
  discountPercent: number
  unit: ProductUnit
  stock: number
}

export type ProductUnit = "piece" | "kg" | "g" | "litre" | "ml" | "pack"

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

function toShopProduct(
  value: unknown,
  includeNonActive = false,
): ShopProduct | null {
  const record = asRecord(value)
  const id = asString(record?._id)
  const name = asString(record?.name)
  if (!record || !id || !name) {
    return null
  }
  if (
    record.deletedAt ||
    (!includeNonActive && record.status !== undefined && record.status !== "active")
  ) {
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
    storeName:
      typeof record.storeName === "string" ? record.storeName : undefined,
    categoryName:
      typeof record.categoryName === "string" ? record.categoryName : undefined,
    isAvailable:
      typeof record.isAvailable === "boolean" ? record.isAvailable : undefined,
  }
}

function toManagedProduct(value: unknown): ManagedProduct | null {
  const record = asRecord(value)
  const product = toShopProduct(value, true)
  if (
    !record ||
    !product ||
    typeof record.stock !== "number" ||
    !Number.isSafeInteger(record.stock) ||
    record.stock < 0
  ) {
    return null
  }
  return { ...product, stock: record.stock }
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
    .map((value) => toShopProduct(value))
    .filter((product): product is ShopProduct => product !== null)
}

export async function fetchManagedProducts(): Promise<ManagedProduct[]> {
  const data = await requestJson("/products/mine")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store product list.",
    )
  }
  return data
    .map(toManagedProduct)
    .filter((product): product is ManagedProduct => product !== null)
}

export async function createManagedProduct(
  input: ManagedProductCreate,
): Promise<void> {
  await requestJson("/products", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
}

export async function updateManagedProduct(
  productId: string,
  input: ManagedProductUpdate,
): Promise<void> {
  await requestJson(`/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
}

export async function deleteManagedProduct(productId: string): Promise<void> {
  await requestJson(`/products/${encodeURIComponent(productId)}`, {
    method: "DELETE",
  })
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
