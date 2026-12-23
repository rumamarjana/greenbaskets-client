"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import type { ShopProduct } from "@/lib/product-api"

export type CartItem = {
  id: string
  name: string
  price: string
  currency: string
  quantity: number
}

type CartContextValue = {
  items: readonly CartItem[]
  count: number
  addItem: (product: ShopProduct, quantity?: number) => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  const addItem = useCallback((product: ShopProduct, quantity = 1) => {
    const amount = Math.max(1, Math.floor(quantity))
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + amount } : item,
        )
      }
      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          currency: product.currency,
          quantity: amount,
        },
      ]
    })
  }, [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      addItem,
    }),
    [items, addItem],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
