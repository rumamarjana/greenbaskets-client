import { AdminOverview } from "@/components/admin/admin-overview"
import { AdminShell } from "@/components/admin/admin-shell"
import { DashboardGate } from "@/components/auth/dashboard-gate"

/** Legacy alias for /dashboard/admin. */
export default function DashboardPage() {
  return (
    <DashboardGate allowedRoles={["ADMIN"]}>
      <AdminShell>
        <AdminOverview />
      </AdminShell>
    </DashboardGate>
  )
}
