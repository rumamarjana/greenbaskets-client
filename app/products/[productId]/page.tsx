import { ProductDetails } from "@/components/customer/product-details"

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ productId: string }>
}) {
  const { productId } = await params
  return <ProductDetails productId={productId} />
}
