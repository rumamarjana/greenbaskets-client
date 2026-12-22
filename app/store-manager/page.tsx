import { DashboardGate } from "@/components/auth/dashboard-gate"
import { StoreManagerOverview } from "@/components/store-manager/store-manager-overview"
import { StoreShell } from "@/components/store-manager/store-shell"

/** Legacy alias for /dashboard/store-manager. */
export default function LegacyStoreManagerPage() {
  return (
    <DashboardGate allowedRoles={["STORE_MANAGER"]}>
      <StoreShell>
        <StoreManagerOverview />
      </StoreShell>
    </DashboardGate>
  )
}
