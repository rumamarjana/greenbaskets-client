import type { ReactNode } from "react"

import { AdminShell } from "@/components/admin/admin-shell"
import { DashboardGate } from "@/components/auth/dashboard-gate"

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardGate allowedRoles={["ADMIN"]}>
      <AdminShell>{children}</AdminShell>
    </DashboardGate>
  )
}
