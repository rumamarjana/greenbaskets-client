import { Store } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function MyStorePage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/store-manager"
      description="Store details and product editing will live here."
      icon={Store}
      title="My Store"
    />
  )
}
