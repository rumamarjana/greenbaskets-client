"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { authClient } from "@/lib/auth-client"
import {
  addCartItem as addCartItemApi,
  clearCart as clearCartApi,
  errorMessage,
  fetchCart,
  fetchCartQuote,
  removeCartItem as removeCartItemApi,
  updateCartItem as updateCartItemApi,
  type Cart,
  type CartQuote,
  type CartQuoteLine,
} from "@/lib/cart-api"
import { DashboardApiError } from "@/lib/dashboard-api"
import type { ShopProduct } from "@/lib/product-api"

export type CartContextValue = {
  cart: Cart | null
  items: readonly CartQuoteLine[]
  count: number
  subtotal: string
  total: string
  currency: string
  isLoading: boolean
  isMutating: boolean
  error: string | null
  refresh: () => void
  refreshQuote: () => Promise<boolean>
  addItem: (product: ShopProduct, quantity?: number) => Promise<boolean>
  updateQuantity: (productId: string, quantity: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  clearCart: () => Promise<void>
  clearError: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

type KeyedCart = { key: string; cart: Cart | null }
type KeyedError = { key: string; message: string | null }

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null
  const [refreshToken, setRefreshToken] = useState(0)
  const currentKey = userId ? `${userId}:${refreshToken}` : ""
  const [cartState, setCartState] = useState<KeyedCart | null>(null)
  const [errorState, setErrorState] = useState<KeyedError | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const refresh = useCallback(() => {
    setRefreshToken((token) => token + 1)
  }, [])

  useEffect(() => {
    if (sessionPending || !currentKey) {
      return
    }

    let cancelled = false
    fetchCart()
      .then((loaded) => {
        if (!cancelled) {
          setCartState({ key: currentKey, cart: loaded })
          setErrorState({ key: currentKey, message: null })
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        if (
          cause instanceof DashboardApiError &&
          (cause.status === 401 || cause.status === 403)
        ) {
          setCartState({ key: currentKey, cart: null })
          setErrorState({ key: currentKey, message: null })
          return
        }
        setErrorState({
          key: currentKey,
          message: errorMessage(cause, "Could not load your cart."),
        })
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(currentKey)
      })

    return () => {
      cancelled = true
    }
  }, [sessionPending, currentKey])

  const cart = cartState?.key === currentKey ? cartState.cart : null
  const error = errorState?.key === currentKey ? errorState.message : null
  const isLoading = Boolean(currentKey) && loadedKey !== currentKey

  const setCurrentCart = useCallback(
    (next: Cart | null) => setCartState({ key: currentKey, cart: next }),
    [currentKey],
  )
  const setCurrentError = useCallback(
    (message: string | null) => setErrorState({ key: currentKey, message }),
    [currentKey],
  )

  const refreshQuote = useCallback(async (): Promise<boolean> => {
    if (!currentKey) return false
    setIsMutating(true)
    setCurrentError(null)
    try {
      const quote: CartQuote | null = await fetchCartQuote()
      if (cartState?.key === currentKey && cart) {
        setCurrentCart({
          ...cart,
          subtotal: quote?.subtotal.amount ?? cart.subtotal,
          quote: quote ?? cart.quote,
        })
      }
      return true
    } catch (cause) {
      setCurrentError(errorMessage(cause, "Could not refresh your cart quote."))
      return false
    } finally {
      setIsMutating(false)
    }
  }, [currentKey, cartState, cart, setCurrentCart, setCurrentError])

  const addItem = useCallback(
    async (product: ShopProduct, quantity = 1) => {
      const amount = Math.max(1, Math.floor(quantity))
      if (!currentKey) {
        setCurrentError("Sign in as a customer to save items to your cart.")
        return false
      }
      setIsMutating(true)
      setCurrentError(null)
      try {
        setCurrentCart(await addCartItemApi(product.id, amount))
        return true
      } catch (cause) {
        setCurrentError(errorMessage(cause, "Could not add this item to your cart."))
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [currentKey, setCurrentCart, setCurrentError],
  )

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (!currentKey) return
      setIsMutating(true)
      setCurrentError(null)
      try {
        setCurrentCart(await updateCartItemApi(productId, quantity))
      } catch (cause) {
        setCurrentError(errorMessage(cause, "Could not update the item quantity."))
      } finally {
        setIsMutating(false)
      }
    },
    [currentKey, setCurrentCart, setCurrentError],
  )

  const removeItem = useCallback(
    async (productId: string) => {
      if (!currentKey) return
      setIsMutating(true)
      setCurrentError(null)
      try {
        setCurrentCart(await removeCartItemApi(productId))
      } catch (cause) {
        setCurrentError(errorMessage(cause, "Could not remove this item from your cart."))
      } finally {
        setIsMutating(false)
      }
    },
    [currentKey, setCurrentCart, setCurrentError],
  )

  const clearCart = useCallback(async () => {
    if (!currentKey) return
    setIsMutating(true)
    setCurrentError(null)
    try {
      await clearCartApi()
      setCurrentCart(null)
    } catch (cause) {
      setCurrentError(errorMessage(cause, "Could not clear your cart."))
    } finally {
      setIsMutating(false)
    }
  }, [currentKey, setCurrentCart, setCurrentError])

  const clearError = useCallback(
    () => setCurrentError(null),
    [setCurrentError],
  )

  const value = useMemo<CartContextValue>(() => {
    const items = cart?.quote.lines ?? []
    return {
      cart,
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: cart?.subtotal ?? cart?.quote.subtotal.amount ?? "0.00",
      total: cart?.quote.total.amount ?? cart?.subtotal ?? "0.00",
      currency: cart?.currency ?? cart?.quote.currency ?? "",
      isLoading,
      isMutating,
      error,
      refresh,
      refreshQuote,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      clearError,
    }
  }, [
    cart,
    isLoading,
    isMutating,
    error,
    refresh,
    refreshQuote,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    clearError,
  ])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
