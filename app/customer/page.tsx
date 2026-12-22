import { DashboardGate } from "@/components/auth/dashboard-gate"
import { CustomerOverview } from "@/components/customer/customer-overview"
import { CustomerShell } from "@/components/customer/customer-shell"

/** Legacy alias for /dashboard/customer. */
export default function LegacyCustomerPage() {
  return (
    <DashboardGate allowedRoles={["CUSTOMER"]}>
      <CustomerShell>
        <CustomerOverview />
      </CustomerShell>
    </DashboardGate>
  )
}
