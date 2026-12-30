"use client"

import { useEffect } from "react"

import { CheckoutMessage } from "@/components/checkout/checkout-view"
import { showToast, type ToastVariant } from "@/lib/toast"

export function PaymentResultView({
  variant,
  toastTitle,
  toastDescription,
  href,
  linkLabel,
  message,
  title,
}: {
  variant: ToastVariant
  toastTitle: string
  toastDescription: string
  href: string
  linkLabel: string
  message: string
  title: string
}) {
  useEffect(() => {
    showToast(
      variant,
      toastTitle,
      toastDescription,
      `payment:result:${variant}`
    )
  }, [variant, toastDescription, toastTitle])

  return (
    <main>
      <CheckoutMessage
        href={href}
        linkLabel={linkLabel}
        message={message}
        title={title}
      />
    </main>
  )
}
