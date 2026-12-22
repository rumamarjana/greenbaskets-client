import { ClipboardList } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function ManageOrdersPage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/store-manager"
      description="Store order management and fulfillment will live here."
      icon={ClipboardList}
      title="Manage Orders"
    />
  )
}
