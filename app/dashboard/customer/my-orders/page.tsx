import { ClipboardList } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function MyOrdersPage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/customer"
      description="Order tracking and order history will live here."
      icon={ClipboardList}
      title="My Orders"
    />
  )
}
