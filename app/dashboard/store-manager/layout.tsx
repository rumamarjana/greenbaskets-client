import type { ReactNode } from "react"

import { DashboardGate } from "@/components/auth/dashboard-gate"
import { StoreShell } from "@/components/store-manager/store-shell"

export default function StoreManagerDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardGate allowedRoles={["STORE_MANAGER"]}>
      <StoreShell>{children}</StoreShell>
    </DashboardGate>
  )
}
