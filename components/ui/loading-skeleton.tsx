"use client"

import { cn } from "@/lib/utils"

/** Base animated placeholder block using the dashboard's neutral palette. */
export function Skeleton({
  className,
}: {
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-[#e9f0ea]", className)}
    />
  )
}

export function PageLoadingSkeleton() {
  return (
    <main
      aria-busy="true"
      className="mx-auto w-full max-w-290 space-y-6 px-4 py-8 sm:px-6"
      role="status"
    >
      <span className="sr-only">Loading page...</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5"
            key={index}
          >
            <Skeleton className="h-3 w-2/5" />
            <Skeleton className="h-7 w-1/2" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
        <div className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    </main>
  )
}

export function DashboardOverviewSkeleton({
  statCards = 4,
}: {
  statCards?: number
}) {
  return (
    <div
      aria-busy="true"
      className="space-y-5"
      role="status"
    >
      <span className="sr-only">Loading dashboard...</span>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: statCards }, (_, index) => (
          <div
            className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5"
            key={index}
          >
            <Skeleton className="h-3 w-2/5" />
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
        <div className="space-y-3 rounded-2xl border border-[#e6eee7] bg-white p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export function ProductCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col rounded-2xl border border-[#e6eee7] bg-white p-4 shadow-[0_4px_18px_rgba(20,83,45,0.03)]"
      style={{ animationDelay: `${Math.min(index * 60, 300)}ms` }}
    >
      <Skeleton className="mb-3 aspect-square w-full rounded-xl" />
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-3/5" />
        <Skeleton className="h-4 w-8" />
      </div>
      <Skeleton className="mt-2 h-3 w-2/5" />
      <Skeleton className="mt-3 h-3 w-4/5" />
      <Skeleton className="mt-3 h-9 w-full rounded-lg" />
    </div>
  )
}

export function ProductDetailsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5" role="status">
      <span className="sr-only">Loading product details...</span>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_28px_rgba(20,83,45,0.04)] sm:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8 lg:gap-12">
          <div className="flex items-start gap-3">
            <div className="flex flex-col gap-2.5">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton className="size-14 rounded-xl" key={index} />
              ))}
            </div>
            <Skeleton className="h-72 w-full max-w-[320px] rounded-2xl sm:h-87.5" />
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-16 w-full" />
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-28 rounded-lg" />
              <Skeleton className="h-10 w-36 rounded-lg" />
            </div>
            <Skeleton className="h-10 w-full max-w-75 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-5/6" />
      </div>
    </div>
  )
}

export function CartSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      role="status"
    >
      <span className="sr-only">Loading your cart...</span>
      <div className="space-y-3">
        {Array.from({ length: 2 }, (_, index) => (
          <div
            className="flex gap-3 rounded-2xl border border-[#e6eee7] bg-white p-4 sm:gap-4"
            key={index}
          >
            <Skeleton className="size-20 shrink-0 rounded-xl sm:size-24" />
            <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-8 w-24 rounded-lg" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5">
        <Skeleton className="h-4 w-32" />
        <div className="mt-5 space-y-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-5 w-1/2" />
        </div>
        <Skeleton className="mt-5 h-11 w-full rounded-xl" />
      </div>
    </div>
  )
}

export function CheckoutSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      role="status"
    >
      <span className="sr-only">Loading checkout...</span>
      <div className="space-y-4 rounded-2xl border border-[#e6eee7] bg-white p-5 sm:p-6">
        <Skeleton className="h-4 w-44" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton className="h-10 w-full" key={index} />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5">
        <Skeleton className="h-4 w-32" />
        <div className="mt-5 space-y-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      </div>
    </div>
  )
}

export function OrderDetailsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5" role="status">
      <span className="sr-only">Loading order details...</span>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="space-y-2" key={index}>
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-[#e6eee7] bg-white p-5">
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="flex items-center justify-between gap-3 border-b border-[#f2f5f2] pb-3 last:border-0"
              key={index}
            >
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function TableRowsSkeleton({
  columns,
  rows = 5,
  className,
}: {
  columns: number
  rows?: number
  className?: string
}) {
  return (
    <div
      aria-busy="true"
      className={cn(
        "overflow-x-auto rounded-2xl border border-[#e7eee7] bg-white p-5",
        className,
      )}
      role="status"
    >
      <span className="sr-only">Loading table data...</span>
      <div className="min-w-[640px] space-y-3">
        <Skeleton className="h-3 w-full" />
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div
            className="grid items-center gap-4 border-b border-[#f2f5f2] pb-3 last:border-0"
            key={rowIndex}
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }, (_, columnIndex) => (
              <Skeleton
                className={cn(
                  "h-3",
                  columnIndex === 0 ? "w-4/5" : "w-3/5",
                )}
                key={columnIndex}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
