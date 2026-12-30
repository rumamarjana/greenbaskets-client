import { PaymentResultView } from "@/components/payment/payment-result-view"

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
    <PaymentResultView
        variant="error"
        toastTitle="Payment not completed"
        toastDescription="Your order is saved and remains unpaid."
        href={retryHref}
        linkLabel={retryHref === "/shop" ? "Continue shopping" : "Retry payment"}
        message="No payment was collected. You can retry payment for this order or continue shopping."
        title="Payment failed"
      />
  )
}
