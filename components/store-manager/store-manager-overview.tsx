"use client"

import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { StatCard } from "@/components/admin/stat-card"
import { formatAdminMoney, type StatIcon, type StatTone } from "@/lib/admin-data"
import {
  DashboardApiError,
  fetchStoreOverview,
  type StoreOverview,
} from "@/lib/dashboard-api"

import { OrderStatus } from "./order-status"
import { StoreProducts } from "./store-products"

type SummaryCard = {
  id: string
  label: string
  value: string
  icon: StatIcon
  tone: StatTone
}

function buildSummaryCards(overview: StoreOverview): SummaryCard[] {
  const sales = overview.totalSales
  return [
    { id: "total-products", label: "Total Products", value: overview.totalProducts.toLocaleString("en-US"), icon: "box", tone: "green" },
    { id: "available-products", label: "Available Products", value: overview.availableProducts.toLocaleString("en-US"), icon: "check", tone: "teal" },
    { id: "low-stock", label: "Low Stock Products", value: overview.lowStockProducts.toLocaleString("en-US"), icon: "alert", tone: "orange" },
    { id: "out-of-stock", label: "Out of Stock Products", value: overview.outOfStockProducts.toLocaleString("en-US"), icon: "x", tone: "purple" },
    { id: "total-orders", label: "Total Orders", value: overview.totalOrders.toLocaleString("en-US"), icon: "orders", tone: "blue" },
    { id: "pending-orders", label: "Pending Orders", value: overview.pendingOrders.toLocaleString("en-US"), icon: "clock", tone: "orange" },
    { id: "completed-orders", label: "Completed Orders", value: overview.completedOrders.toLocaleString("en-US"), icon: "check", tone: "green" },
    { id: "total-sales", label: "Total Sales", value: formatAdminMoney(sales.amount, sales.currency), icon: "dollar", tone: "purple" },
  ]
}

type LoadedData = {
  token: number
  overview: StoreOverview | null
  error: string | null
}

export function StoreManagerOverview() {
  const [refreshToken, setRefreshToken] = useState(0)
  const [data, setData] = useState<LoadedData | null>(null)
  const isLoading = data?.token !== refreshToken
  const overview = isLoading ? null : data.overview
  const error = isLoading ? null : data.error

  useEffect(() => {
    let cancelled = false

    fetchStoreOverview()
      .then((loaded) => {
        if (!cancelled) {
          setData({ token: refreshToken, overview: loaded, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setData({
            token: refreshToken,
            overview: null,
            error:
              cause instanceof DashboardApiError
                ? cause.message
                : "We couldn't load your store dashboard.",
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [refreshToken])

  const reload = useCallback(() => {
    setRefreshToken((token) => token + 1)
  }, [])

  const isEmpty =
    overview !== null &&
    overview.totalProducts === 0 &&
    overview.totalOrders === 0 &&
    overview.totalSales.amount === "0.00"

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Store Manager Dashboard
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Manage your store and orders
            {overview?.storeName ? ` · ${overview.storeName}` : ""}
          </p>
        </div>
        {!isLoading && !error && (
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ebe4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4c6053] transition-colors hover:border-[#14532d]/30 hover:text-[#14532d] disabled:opacity-60"
            disabled={isLoading}
            onClick={reload}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Refresh
          </button>
        )}
      </div>

      {isLoading && (
        <div
          aria-busy="true"
          className="flex items-center gap-2 rounded-2xl border border-[#e7eee7] bg-white px-5 py-10 text-[13px] font-medium text-[#7a8b80]"
          role="status"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Loading store dashboard...
        </div>
      )}

      {!isLoading && error && (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-[#f6d5d5] bg-[#fff5f5] px-5 py-6 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-2.5 text-[#9f1d1d]">
            <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
            <div>
              <p className="text-[13px] font-bold">Unable to load store dashboard</p>
              <p className="mt-0.5 text-[12px]">{error}</p>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#14532d] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#166534] sm:self-auto"
            onClick={reload}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Try Again
          </button>
        </div>
      )}

      {!isLoading && !error && overview && (
        <>
          {isEmpty && (
            <div className="rounded-2xl border border-[#e7eee7] bg-[#f6faf6] px-5 py-3.5 text-[12px] text-[#55685c]">
              {overview.storeId
                ? "No products, orders, or sales have been recorded for your store yet."
                : "No store is assigned to your manager account yet. Contact an administrator to get access."}
            </div>
          )}

          <section
            aria-label="Store metrics"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {buildSummaryCards(overview).map((stat) => (
              <StatCard
                icon={stat.icon}
                key={stat.id}
                label={stat.label}
                tone={stat.tone}
                value={stat.value}
              />
            ))}
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <StoreProducts products={overview.products} />
            <OrderStatus segments={overview.orderStatusBreakdown} />
          </div>
        </>
      )}
    </div>
  )
}
