import { UserRound } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function CustomerProfilePage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/customer"
      description="Account settings and profile management will live here."
      icon={UserRound}
      title="Profile"
    />
  )
}
