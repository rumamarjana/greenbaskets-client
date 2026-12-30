"use client"

import { AlertCircle, LoaderCircle, RefreshCw, Search } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { formatAdminMoney } from "@/lib/admin-data"
import { DashboardApiError } from "@/lib/dashboard-api"
import { buildPageNumbers } from "@/lib/product-api"
import {
  fetchAdminTransactions,
  formatTransactionDate,
  TRANSACTION_STATUS_OPTIONS,
  transactionStatusLabel,
  transactionStatusTone,
  type TransactionPage,
} from "@/lib/transaction-api"
import { cn } from "@/lib/utils"

type LoadedData = {
  token: string
  result: TransactionPage | null
  error: string | null
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

export function TransactionsView() {
  const { query: sharedQuery } = useDashboardSearch()
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshToken, setRefreshToken] = useState(0)
  const [data, setData] = useState<LoadedData | null>(null)

  const q = `${sharedQuery} ${debouncedSearch}`.trim()
  const fetchKey = `${q}|${status}|${page}|${limit}|${refreshToken}`
  const isLoading = data?.token !== fetchKey
  const result = isLoading ? null : data.result
  const loadError = isLoading ? null : data.error
  const transactions = result?.items ?? []
  const pagination = result?.pagination

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let cancelled = false
    fetchAdminTransactions({
      q: q || undefined,
      status,
      page,
      limit,
    })
      .then((loaded) => {
        if (!cancelled) {
          setData({ token: fetchKey, result: loaded, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setData({
            token: fetchKey,
            result: null,
            error: errorMessage(cause, "We couldn't load transactions."),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [q, status, page, limit, fetchKey])

  const reload = useCallback(() => {
    setRefreshToken((token) => token + 1)
  }, [])

  const hasFilters = Boolean(q) || status !== "all"
  const totalItems = pagination?.totalItems ?? 0
  const currentPage = pagination?.page ?? page
  const totalPages = pagination?.totalPages ?? 0
  const startItem =
    totalItems === 0 ? 0 : (currentPage - 1) * (pagination?.limit ?? limit) + 1
  const endItem = Math.min(
    totalItems,
    (currentPage - 1) * (pagination?.limit ?? limit) + transactions.length,
  )

  function clearFilters() {
    setSearch("")
    setDebouncedSearch("")
    setStatus("all")
    setPage(1)
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Transactions
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            All payment transactions across the platform
          </p>
        </div>
        <button
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ebe4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4c6053] transition-colors hover:border-[#14532d]/30 hover:text-[#14532d] disabled:opacity-60"
          disabled={isLoading}
          onClick={reload}
          type="button"
        >
          <RefreshCw aria-hidden="true" size={12} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e7eee7] bg-white p-4 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <label className="flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#dfe8df] bg-white px-3">
          <Search aria-hidden="true" className="shrink-0 text-[#9aa99f]" size={15} />
          <input
            aria-label="Search transactions"
            className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-[#162b20] placeholder:text-[#9aa99f] focus:outline-none"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search transaction ID, customer, order ID, amount..."
            type="search"
            value={search}
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-[#617267]">Status</span>
          <select
            aria-label="Filter by status"
            className="h-9 rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            value={status}
          >
            {TRANSACTION_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-[#617267]">Rows</span>
          <select
            aria-label="Rows per page"
            className="h-9 rounded-lg border border-[#dfe8df] bg-white px-2.5 text-[12px] text-[#162b20] outline-none focus:border-[#65a878]"
            onChange={(event) => {
              setLimit(Number(event.target.value))
              setPage(1)
            }}
            value={limit}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
        {hasFilters && (
          <button
            className="h-9 rounded-lg border border-[#d8ebdc] bg-[#eef8ef] px-3 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#dff1e2]"
            onClick={clearFilters}
            type="button"
          >
            Clear
          </button>
        )}
      </div>

      <section className="rounded-2xl border border-[#e7eee7] bg-white shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        {isLoading ? (
          <div
            aria-busy="true"
            className="flex items-center gap-2 px-5 py-14 text-[12px] font-medium text-[#7a8b80]"
            role="status"
          >
            <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
            Loading transactions...
          </div>
        ) : loadError ? (
          <div
            aria-live="assertive"
            className="flex flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <div className="flex items-start gap-2.5 text-[#9f1d1d]">
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
              <div>
                <p className="text-[13px] font-bold">Unable to load transactions</p>
                <p className="mt-0.5 text-[12px]">{loadError}</p>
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
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                    <th className="px-5 py-3.5 font-semibold">Transaction ID</th>
                    <th className="px-3 py-3.5 font-semibold">Customer</th>
                    <th className="px-3 py-3.5 font-semibold">Order ID</th>
                    <th className="px-3 py-3.5 font-semibold">Amount</th>
                    <th className="px-3 py-3.5 font-semibold">Payment Method</th>
                    <th className="px-3 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                      key={transaction.id}
                    >
                      <td className="px-5 py-3 font-medium text-[#1b3023]">
                        {transaction.transactionId}
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-medium text-[#1b3023]">
                          {transaction.customer}
                        </span>
                        {transaction.customerEmail && (
                          <span className="block text-[10px] text-[#87978c]">
                            {transaction.customerEmail}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono text-[10px]">
                        {transaction.orderId}
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        {formatAdminMoney(
                          transaction.amount,
                          transaction.currency,
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {transaction.paymentMethod}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                            transactionStatusTone(transaction.status),
                          )}
                        >
                          {transactionStatusLabel(transaction.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#617267]">
                        {formatTransactionDate(transaction.createdAt)}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td
                        className="px-5 py-14 text-center text-[12px] text-[#87978c]"
                        colSpan={7}
                      >
                        {hasFilters
                          ? "No transactions match your filters."
                          : "No transactions have been recorded yet."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalItems > 0 && pagination && (
              <nav
                aria-label="Transaction pages"
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1ed] px-5 py-3 text-[11px] text-[#617267]"
              >
                <span>
                  Showing {startItem}&ndash;{endItem} of {totalItems} transactions
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    className="rounded-lg border border-[#d8ebdc] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef] disabled:opacity-50"
                    disabled={isLoading || !pagination.hasPrevious}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    type="button"
                  >
                    Previous
                  </button>
                  {buildPageNumbers(currentPage, totalPages).map((item, index) =>
                    item === "ellipsis" ? (
                      <span className="px-1" key={`ellipsis-${index}`}>
                        …
                      </span>
                    ) : (
                      <button
                        aria-current={item === currentPage ? "page" : undefined}
                        className={cn(
                          "size-8 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-50",
                          item === currentPage
                            ? "border-[#14532d] bg-[#14532d] text-white"
                            : "border-[#d8ebdc] bg-white text-[#14532d] hover:bg-[#eef8ef]",
                        )}
                        disabled={isLoading}
                        key={item}
                        onClick={() => setPage(item)}
                        type="button"
                      >
                        {item}
                      </button>
                    ),
                  )}
                  <button
                    className="rounded-lg border border-[#d8ebdc] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef] disabled:opacity-50"
                    disabled={isLoading || !pagination.hasNext}
                    onClick={() => setPage((current) => current + 1)}
                    type="button"
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  )
}
