import { CheckoutMessage } from "@/components/checkout/checkout-view"

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[] }>
}) {
  const { orderId } = await searchParams
  const id = typeof orderId === "string" ? orderId.trim() : ""
  const hasOrder = /^[0-9a-fA-F]{24}$/.test(id)

  return (
    <main>
      <CheckoutMessage
        href={
          hasOrder
            ? `/dashboard/customer/my-orders/${id}`
            : "/dashboard/customer/my-orders"
        }
        linkLabel={hasOrder ? "View your order" : "My Orders"}
        message="Your payment was completed successfully. Thank you for shopping with GreenBasket."
        title="Payment successful"
      />
    </main>
  )
}
