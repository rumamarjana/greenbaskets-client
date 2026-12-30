import {
  DashboardOverviewSkeleton,
  Skeleton,
} from "@/components/ui/loading-skeleton"

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-290 space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <DashboardOverviewSkeleton statCards={8} />
    </main>
  )
}
