import { ProductDetails } from "@/components/customer/product-details"
import { readProductPurchaseIntent } from "@/lib/purchase-intent"

export default async function ProductDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>
  searchParams: Promise<{
    purchaseAction?: string | string[]
    quantity?: string | string[]
  }>
}) {
  const [{ productId }, query] = await Promise.all([params, searchParams])
  const purchaseParams = new URLSearchParams()
  if (typeof query.purchaseAction === "string") {
    purchaseParams.set("purchaseAction", query.purchaseAction)
  }
  if (typeof query.quantity === "string") {
    purchaseParams.set("quantity", query.quantity)
  }
  const pendingPurchase = readProductPurchaseIntent(productId, purchaseParams)

  return (
    <ProductDetails
      key={productId}
      pendingPurchase={pendingPurchase}
      productId={productId}
    />
  )
}
