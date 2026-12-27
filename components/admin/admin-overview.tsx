"use client"

import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import {
  formatAdminMoney,
  type StatIcon,
  type StatTone,
} from "@/lib/admin-data"
import {
  DashboardApiError,
  fetchAdminOverview,
  type AdminOverview,
} from "@/lib/dashboard-api"

import { MonthlyOrdersChart } from "./monthly-orders-chart"
import { OrderStatus } from "./order-status"
import { RecentTransactions } from "./recent-transactions"
import { RevenueChart } from "./revenue-chart"
import { StatCard } from "./stat-card"
import { TopProducts } from "./top-products"

type SummaryCard = {
  id: string
  label: string
  value: string
  icon: StatIcon
  tone: StatTone
}

function buildSummaryCards(overview: AdminOverview): SummaryCard[] {
  const revenue = overview.successfulPaymentRevenue
  return [
    { id: "total-users", label: "Total Users", value: overview.totalUsers.toLocaleString("en-US"), icon: "users", tone: "blue" },
    { id: "customers", label: "Customers", value: overview.customers.toLocaleString("en-US"), icon: "users", tone: "green" },
    { id: "store-managers", label: "Store Managers", value: overview.storeManagers.toLocaleString("en-US"), icon: "store", tone: "purple" },
    { id: "active-stores", label: "Active Stores", value: overview.activeStores.toLocaleString("en-US"), icon: "store", tone: "teal" },
    { id: "products", label: "Products", value: overview.products.toLocaleString("en-US"), icon: "box", tone: "orange" },
    { id: "orders", label: "Total Orders", value: overview.orders.toLocaleString("en-US"), icon: "orders", tone: "purple" },
    { id: "confirmed-orders", label: "Confirmed Orders", value: overview.confirmedOrders.toLocaleString("en-US"), icon: "check", tone: "green" },
    { id: "revenue", label: "Successful Revenue", value: formatAdminMoney(revenue.amount, revenue.currency), icon: "dollar", tone: "teal" },
  ]
}

type LoadedData = {
  token: number
  overview: AdminOverview | null
  error: string | null
}

export function AdminOverview() {
  const [refreshToken, setRefreshToken] = useState(0)
  const [data, setData] = useState<LoadedData | null>(null)
  const isLoading = data?.token !== refreshToken
  const overview = isLoading ? null : data.overview
  const error = isLoading ? null : data.error

  useEffect(() => {
    let cancelled = false

    fetchAdminOverview()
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
                : "We couldn't load the admin dashboard.",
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
    overview.orders === 0 &&
    overview.totalUsers === 0 &&
    overview.products === 0

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">Platform Overview</p>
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
          Loading admin dashboard...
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
              <p className="text-[13px] font-bold">Unable to load dashboard</p>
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
              No platform activity has been recorded yet. Metrics and charts will
              populate as users, orders, and payments arrive.
            </div>
          )}

          <section
            aria-label="Platform metrics"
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

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <RevenueChart points={overview.monthlyTrend} />
            <MonthlyOrdersChart points={overview.monthlyTrend} />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <OrderStatus
              items={overview.orderStatusBreakdown}
              totalOrders={overview.orders}
            />
            <TopProducts products={overview.topProducts} />
          </div>

          <RecentTransactions orders={overview.latestOrders} />
        </>
      )}
    </div>
  )
}
