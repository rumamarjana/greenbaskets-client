"use client"

import Link from "next/link"
import { ShoppingCart } from "lucide-react"

import { useCart } from "./cart-provider"

export function CartIndicator() {
  const { count } = useCart()

  return (
    <Link
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="cart-indicator"
      href="/shop"
    >
      <ShoppingCart aria-hidden="true" size={19} strokeWidth={2} />
      {count > 0 && <span className="cart-count">{count}</span>}
    </Link>
  )
}
