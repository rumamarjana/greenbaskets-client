"use client"

import { useCallback } from "react"
import { useRouter } from "next/navigation"

import { authClient } from "@/lib/auth-client"
import {
  getCanonicalDashboard,
  isCustomerRole,
  normalizeRole,
} from "@/lib/dashboard-roles"
import {
  buildPurchaseSignInHref,
  type PurchaseAction,
} from "@/lib/purchase-intent"

type PurchaseOperation = () => Promise<boolean> | boolean

export function useCustomerPurchase() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()

  const runPurchase = useCallback(
    async (
      productId: string,
      action: PurchaseAction,
      quantity: number,
      perform: PurchaseOperation,
    ): Promise<boolean> => {
      if (isPending) {
        return false
      }

      if (!session?.user) {
        router.push(
          buildPurchaseSignInHref({ productId, action, quantity }),
        )
        return false
      }

      if (!isCustomerRole(session.user.role)) {
        const role = normalizeRole(session.user.role)
        router.replace(role ? getCanonicalDashboard(role) : "/")
        return false
      }

      return Boolean(await perform())
    },
    [isPending, router, session],
  )

  return { isPending, runPurchase, session }
}
