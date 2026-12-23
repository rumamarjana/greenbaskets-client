export type PurchaseAction = "add-to-cart" | "buy-now"

export type PurchaseIntent = {
  productId: string
  action: PurchaseAction
  quantity: number
}

const MAX_PRODUCT_ID_LENGTH = 128
const MAX_PURCHASE_QUANTITY = 99

function isPurchaseAction(value: string | null): value is PurchaseAction {
  return value === "add-to-cart" || value === "buy-now"
}

function parseQuantity(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }
  const quantity = Number(value)
  return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_PURCHASE_QUANTITY
    ? quantity
    : null
}

function parseProductId(value: string | null): string | null {
  const productId = value?.trim()
  if (
    !productId ||
    productId.length > MAX_PRODUCT_ID_LENGTH ||
    /[\u0000-\u001f]/.test(productId)
  ) {
    return null
  }
  return productId
}

export function readSignInPurchaseIntent(
  params: URLSearchParams,
): PurchaseIntent | null {
  const productId = parseProductId(params.get("productId"))
  const action = params.get("action")
  const quantity = parseQuantity(params.get("quantity"))
  if (!productId || !isPurchaseAction(action) || quantity === null) {
    return null
  }
  return { productId, action, quantity }
}

export function readProductPurchaseIntent(
  productId: string,
  params: URLSearchParams,
): PurchaseIntent | null {
  const validatedProductId = parseProductId(productId)
  const action = params.get("purchaseAction")
  const quantity = parseQuantity(params.get("quantity"))
  if (!validatedProductId || !isPurchaseAction(action) || quantity === null) {
    return null
  }
  return { productId: validatedProductId, action, quantity }
}

export function buildPurchaseSignInHref(intent: PurchaseIntent): string {
  const params = new URLSearchParams({
    productId: intent.productId,
    action: intent.action,
    quantity: String(intent.quantity),
  })
  return `/auth/sign-in?${params.toString()}`
}

export function buildProductPurchaseHref(intent: PurchaseIntent): string {
  const params = new URLSearchParams({
    purchaseAction: intent.action,
    quantity: String(intent.quantity),
  })
  return `/products/${encodeURIComponent(intent.productId)}?${params.toString()}`
}

export function buildProductHref(productId: string): string {
  return `/products/${encodeURIComponent(productId)}`
}

export function getPostSignInDestination(
  role: string,
  dashboardPath: string,
  intent: PurchaseIntent | null,
): string {
  return intent && role === "CUSTOMER"
    ? buildProductPurchaseHref(intent)
    : dashboardPath
}
