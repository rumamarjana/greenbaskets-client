import { PaymentResultView } from "@/components/payment/payment-result-view"

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[] }>
}) {
  const { orderId } = await searchParams
  const id = typeof orderId === "string" ? orderId.trim() : ""
  const hasOrder = /^[0-9a-fA-F]{24}$/.test(id)

  return (
    <PaymentResultView
        variant="success"
        toastTitle="Payment confirmed"
        toastDescription="Your order payment has been received."
        href={
          hasOrder
            ? `/dashboard/customer/my-orders/${id}`
            : "/dashboard/customer/my-orders"
        }
        linkLabel={hasOrder ? "View your order" : "My Orders"}
        message="Thank you for shopping with GreenBasket. You can review your order and delivery progress below."
        title="Payment successful"
      />
  )
}
