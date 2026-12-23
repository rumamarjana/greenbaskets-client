import { ShopCatalog } from "@/components/customer/shop-catalog"

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams
  return (
    <ShopCatalog initialCategoryId={typeof category === "string" ? category : undefined} />
  )
}
