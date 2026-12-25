import { CheckoutMessage } from "@/components/checkout/checkout-view"

export default function PaymentSuccessPage() {
  return (
    <main>
      <CheckoutMessage
        href="/shop"
        linkLabel="Continue shopping"
        message="Your payment was completed successfully. Thank you for shopping with GreenBasket."
        title="Payment successful"
      />
    </main>
  )
}
