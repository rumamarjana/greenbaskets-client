import { UserRound } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function StoreManagerProfilePage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/store-manager"
      description="Account settings and profile management will live here."
      icon={UserRound}
      title="Profile"
    />
  )
}
