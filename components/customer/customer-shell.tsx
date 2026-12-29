"use client"

import type { ReactNode } from "react"

import { AiGroceryAssistant } from "@/components/customer/ai-grocery-assistant"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { useSignOut } from "@/hooks/use-sign-out"
import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { CUSTOMER_NAV_ITEMS } from "@/lib/dashboard-roles"

export function CustomerShell({ children }: { children: ReactNode }) {
  const { user } = useDashboardAccess()
  const { signOut, isSigningOut } = useSignOut()

  return (
    <DashboardShell
      isSigningOut={isSigningOut}
      navItems={CUSTOMER_NAV_ITEMS}
      onSignOut={signOut}
      role="CUSTOMER"
      user={user}
    >
      {children}
      <AiGroceryAssistant />
    </DashboardShell>
  )
}
