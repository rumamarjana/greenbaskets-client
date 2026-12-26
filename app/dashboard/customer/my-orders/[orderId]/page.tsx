import { CustomerOrderView } from "@/components/customer/customer-order-view"

export default async function CustomerOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  return <CustomerOrderView orderId={orderId} />
}
