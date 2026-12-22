import { UserRound } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function AdminProfilePage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/admin"
      description="Account settings and profile management will live here."
      icon={UserRound}
      title="Profile"
    />
  )
}
