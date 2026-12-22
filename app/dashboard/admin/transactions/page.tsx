import { ArrowLeftRight } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function TransactionsPage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/admin"
      description="The full transactions view is coming soon. Recent transactions are already available on the Admin Dashboard."
      icon={ArrowLeftRight}
      title="Transactions"
    />
  )
}
