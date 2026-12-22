import type { ReactNode } from "react"

import { DashboardGate } from "@/components/auth/dashboard-gate"
import { CustomerShell } from "@/components/customer/customer-shell"

export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardGate allowedRoles={["CUSTOMER"]}>
      <CustomerShell>{children}</CustomerShell>
    </DashboardGate>
  )
}
