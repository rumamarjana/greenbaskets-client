import { PlusCircle } from "lucide-react"

import { PlaceholderView } from "@/components/admin/placeholder-view"

export default function AddProductsPage() {
  return (
    <PlaceholderView
      dashboardHref="/dashboard/store-manager"
      description="Product creation and inventory management will live here."
      icon={PlusCircle}
      title="Add Products"
    />
  )
}
