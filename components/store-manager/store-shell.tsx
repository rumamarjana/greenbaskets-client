"use client"

import type { ReactNode } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { useSignOut } from "@/hooks/use-sign-out"
import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { STORE_MANAGER_NAV_ITEMS } from "@/lib/dashboard-roles"

export function StoreShell({ children }: { children: ReactNode }) {
  const { user } = useDashboardAccess()
  const { signOut, isSigningOut } = useSignOut()

  return (
    <DashboardShell
      isSigningOut={isSigningOut}
      navItems={STORE_MANAGER_NAV_ITEMS}
      onSignOut={signOut}
      role="STORE_MANAGER"
      user={user}
    >
      {children}
    </DashboardShell>
  )
}
