import { CheckoutMessage } from "@/components/checkout/checkout-view"

export default async function PaymentFailurePage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>
}) {
  const { orderId } = await searchParams
  const retryHref =
    typeof orderId === "string" && /^[0-9a-fA-F]{24}$/.test(orderId)
      ? `/payments/${orderId}`
      : "/shop"

  return (
    <main>
      <CheckoutMessage
        href={retryHref}
        linkLabel={retryHref === "/shop" ? "Continue shopping" : "Retry payment"}
        message="Your payment could not be completed. Your order is saved and unpaid."
        title="Payment failed"
      />
    </main>
  )
}
