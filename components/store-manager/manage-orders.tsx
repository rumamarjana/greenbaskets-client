"use client"

import { AlertCircle, LoaderCircle, RefreshCw, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { formatAdminMoney } from "@/lib/admin-data"
import {
  DashboardApiError,
  fetchManagerOrders,
  updateManagerOrderStatus,
  type ManagerOrderStatus,
  type OrderRecord,
} from "@/lib/order-api"
import { cn } from "@/lib/utils"

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  ready_for_delivery: "Ready for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  confirmed: "Processing",
  accepted: "Processing",
  preparing: "Processing",
  ready: "Ready for Delivery",
  out_for_delivery: "Ready for Delivery",
}

const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-[#fff3e0] text-[#c2660a]",
  Processing: "bg-[#eef2ff] text-[#4338ca]",
  "Ready for Delivery": "bg-[#e6f7eb] text-[#15803d]",
  Delivered: "bg-[#d8efde] text-[#15803d]",
  Cancelled: "bg-[#feecec] text-[#dc2626]",
}

const ALLOWED_TRANSITIONS: Record<ManagerOrderStatus, readonly ManagerOrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["ready_for_delivery", "cancelled"],
  ready_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
}

const FILTER_STATUSES = [
  "pending",
  "processing",
  "ready_for_delivery",
  "delivered",
  "cancelled",
] as const

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
}

function currentStatusKey(status: string): ManagerOrderStatus {
  return status in ALLOWED_TRANSITIONS
    ? (status as ManagerOrderStatus)
    : "pending"
}

function formatOrderDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      })
}

function orderMatchesQuery(order: OrderRecord, query: string): boolean {
  if (!query) return true
  return [
    order.id,
    order.customer.name,
    order.customer.email,
    order.orderStatus,
    statusLabel(order.orderStatus),
    order.paymentStatus,
    order.pricing.total.amount,
    ...order.items.flatMap((item) => [item.name, String(item.quantity)]),
  ]
    .join(" ")
    .toLowerCase()
    .includes(query)
}

function StatusBadge({ status }: { status: string }) {
  const label = statusLabel(status)
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
        STATUS_STYLES[label] ?? "bg-[#edf2ed] text-[#55685c]",
      )}
    >
      {label}
    </span>
  )
}

function PaymentBadge({ status }: { status: string }) {
  const label = status === "paid" ? "Paid" : status === "unpaid" ? "Unpaid" : status
  const styles =
    status === "paid"
      ? "bg-[#e6f7eb] text-[#15803d]"
      : status === "unpaid"
        ? "bg-[#fff3e0] text-[#c2660a]"
        : "bg-[#feecec] text-[#dc2626]"
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
        styles,
      )}
    >
      {label}
    </span>
  )
}

type LoadedData = {
  token: number
  orders: OrderRecord[]
  error: string | null
}

export function ManageOrders() {
  const { query: sharedQuery } = useDashboardSearch()
  const [refreshToken, setRefreshToken] = useState(0)
  const [data, setData] = useState<LoadedData | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [paymentFilter, setPaymentFilter] = useState<string>("all")
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isLoading = data?.token !== refreshToken
  const orders = useMemo(
    () => (isLoading ? [] : data.orders),
    [isLoading, data],
  )
  const loadError = isLoading ? null : data.error

  useEffect(() => {
    let cancelled = false
    fetchManagerOrders()
      .then((loaded) => {
        if (!cancelled) {
          setData({ token: refreshToken, orders: loaded, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setData({
            token: refreshToken,
            orders: [],
            error:
              cause instanceof DashboardApiError
                ? cause.message
                : "We couldn't load your store orders.",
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

  const normalizedQuery = `${sharedQuery} ${search}`.trim().toLowerCase()
  const visibleOrders = useMemo(
    () =>
      orders.filter((order) => {
        if (
          statusFilter !== "all" &&
          currentStatusKey(order.orderStatus) !== statusFilter
        ) {
          return false
        }
        if (paymentFilter !== "all" && order.paymentStatus !== paymentFilter) {
          return false
        }
        return orderMatchesQuery(order, normalizedQuery)
      }),
    [orders, statusFilter, paymentFilter, normalizedQuery],
  )

  const selectedOrder =
    detailOrder?.id === selectedOrderId
      ? detailOrder
      : orders.find((order) => order.id === selectedOrderId) ?? null

  async function handleStatusUpdate(
    order: OrderRecord,
    nextStatus: ManagerOrderStatus,
  ) {
    setUpdateError(null)
    setSuccessMessage(null)
    setUpdatingOrderId(order.id)
    try {
      const updated = await updateManagerOrderStatus(order.id, nextStatus)
      setData((current) =>
        current
          ? {
              ...current,
              orders: current.orders.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            }
          : current,
      )
      if (detailOrder?.id === updated.id) {
        setDetailOrder(updated)
      }
      setSuccessMessage(
        `Order #${updated.id.slice(-6).toUpperCase()} updated to ${statusLabel(updated.orderStatus)}.`,
      )
    } catch (cause: unknown) {
      setUpdateError(
        cause instanceof DashboardApiError
          ? cause.message
          : "We couldn't update this order status.",
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#162b20] sm:text-[26px]">
            Manage Orders
          </h1>
          <p className="mt-1 text-[12px] font-medium text-[#7a8b80]">
            Review and fulfill orders placed at your store.
          </p>
        </div>
        {!isLoading && !loadError && (
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ebe4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4c6053] transition-colors hover:border-[#14532d]/30 hover:text-[#14532d]"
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
          Loading store orders...
        </div>
      )}

      {!isLoading && loadError && (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-[#f6d5d5] bg-[#fff5f5] px-5 py-6 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-2.5 text-[#9f1d1d]">
            <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
            <div>
              <p className="text-[13px] font-bold">Unable to load store orders</p>
              <p className="mt-0.5 text-[12px]">{loadError}</p>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#14532d] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#166534] sm:self-auto"
            onClick={reload}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Try Again
          </button>
        </div>
      )}

      {!isLoading && !loadError && (
        <>
          {updateError && (
            <div
              className="flex items-start gap-2 rounded-xl border border-[#f6d5d5] bg-[#fff5f5] px-4 py-3 text-[12px] font-medium text-[#9f1d1d]"
              role="alert"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
              {updateError}
            </div>
          )}
          {successMessage && (
            <div className="rounded-xl border border-[#d8efde] bg-[#eef8f0] px-4 py-3 text-[12px] font-semibold text-[#15803d]">
              {successMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e7eee7] bg-white px-4 py-3">
            <input
              aria-label="Search orders"
              className="min-w-[200px] flex-1 rounded-lg border border-[#e4ebe4] bg-white px-3 py-2 text-[12px] text-[#1b3023] outline-none placeholder:text-[#9aa99f] focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order ID, customer, product, or amount"
              type="search"
              value={search}
            />
            <label className="flex items-center gap-2 text-[11px] font-semibold text-[#55685c]">
              Order status
              <select
                className="rounded-lg border border-[#e4ebe4] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#33473b] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="all">All statuses</option>
                {FILTER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-[#55685c]">
              Payment
              <select
                className="rounded-lg border border-[#e4ebe4] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#33473b] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
                onChange={(event) => setPaymentFilter(event.target.value)}
                value={paymentFilter}
              >
                <option value="all">All payments</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </label>
          </div>

          {orders.length === 0 ? (
            <div className="flex min-h-[180px] items-center justify-center rounded-2xl border border-[#e7eee7] bg-white text-[12px] text-[#87978c]">
              No orders have been placed at your store yet.
            </div>
          ) : (
            <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#1b3023]">
                  Store Orders
                </h2>
                <span className="text-[11px] font-semibold text-[#87978c]">
                  {visibleOrders.length} of {orders.length} orders
                </span>
              </div>

              {visibleOrders.length === 0 ? (
                <div className="flex min-h-[140px] items-center justify-center text-[12px] text-[#87978c]">
                  No orders match the selected filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                        <th className="pb-2.5 pr-3 font-semibold">Order ID</th>
                        <th className="pb-2.5 pr-3 font-semibold">Customer</th>
                        <th className="pb-2.5 pr-3 font-semibold">Products</th>
                        <th className="pb-2.5 pr-3 font-semibold">Quantity</th>
                        <th className="pb-2.5 pr-3 font-semibold">Amount</th>
                        <th className="pb-2.5 pr-3 font-semibold">Payment</th>
                        <th className="pb-2.5 pr-3 font-semibold">Order Status</th>
                        <th className="pb-2.5 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrders.map((order) => {
                        const key = currentStatusKey(order.orderStatus)
                        const transitions = ALLOWED_TRANSITIONS[key]
                        return (
                          <tr
                            className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                            key={order.id}
                          >
                            <td className="py-3 pr-3 font-semibold text-[#1b3023]">
                              #{order.id.slice(-8).toUpperCase()}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="font-semibold">{order.customer.name || "—"}</div>
                              {order.customer.email && (
                                <div className="text-[10px] text-[#87978c]">
                                  {order.customer.email}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              {order.items.map((item) => item.name).join(", ") || "—"}
                            </td>
                            <td className="py-3 pr-3">
                              {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                            </td>
                            <td className="py-3 pr-3 font-semibold">
                              {formatAdminMoney(
                                order.pricing.total.amount,
                                order.pricing.currency,
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <PaymentBadge status={order.paymentStatus} />
                            </td>
                            <td className="py-3 pr-3">
                              <div className="flex flex-col items-start gap-1">
                                <StatusBadge status={order.orderStatus} />
                                {transitions.length > 0 && (
                                  <select
                                    aria-label={`Update status for order ${order.id}`}
                                    className="rounded-md border border-[#e4ebe4] bg-white px-1.5 py-1 text-[10px] font-semibold text-[#4c6053] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30 disabled:opacity-50"
                                    disabled={updatingOrderId === order.id}
                                    onChange={(event) =>
                                      void handleStatusUpdate(
                                        order,
                                        event.target.value as ManagerOrderStatus,
                                      )
                                    }
                                    value=""
                                  >
                                    <option value="">Update status...</option>
                                    {transitions.map((status) => (
                                      <option
                                        disabled={
                                          status === "delivered" &&
                                          order.paymentStatus !== "paid"
                                        }
                                        key={status}
                                        value={status}
                                      >
                                        {STATUS_LABELS[status]}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </td>
                            <td className="py-3">
                              <button
                                className="rounded-md bg-[#14532d] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1d683b]"
                                onClick={() => {
                                  setDetailOrder(order)
                                  setSelectedOrderId(order.id)
                                  setUpdateError(null)
                                }}
                                type="button"
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {selectedOrder && (
        <div
          aria-label="Order details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
        >
          <div className="max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-2xl border border-[#e7eee7] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#1b3023]">
                  Order #{selectedOrder.id.slice(-8).toUpperCase()}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#87978c]">
                  Placed {formatOrderDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                aria-label="Close order details"
                className="rounded-lg p-1 text-[#7a8b80] hover:bg-[#f2f5f2] hover:text-[#1b3023]"
                onClick={() => {
                  setSelectedOrderId(null)
                  setDetailOrder(null)
                }}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#f6faf6] p-4 text-[11px] sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#87978c]">Customer</p>
                <p className="mt-0.5 font-semibold text-[#1b3023]">
                  {selectedOrder.customer.name || "—"}
                </p>
                <p className="text-[#55685c]">{selectedOrder.customer.email || "—"}</p>
              </div>
              <div>
                <p className="font-semibold text-[#87978c]">Delivery Address</p>
                <p className="mt-0.5 text-[#33473b]">
                  {[
                    selectedOrder.deliveryDetails.address.line1,
                    selectedOrder.deliveryDetails.address.line2,
                    selectedOrder.deliveryDetails.address.city,
                    selectedOrder.deliveryDetails.address.postalCode,
                    selectedOrder.deliveryDetails.address.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="text-[#55685c]">
                  Contact: {selectedOrder.deliveryDetails.contact.phone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#87978c]">Payment:</span>
                <PaymentBadge status={selectedOrder.paymentStatus} />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#87978c]">Order status:</span>
                <StatusBadge status={selectedOrder.orderStatus} />
              </div>
            </div>

            <h3 className="mt-5 mb-2 text-[13px] font-bold text-[#1b3023]">
              Products
            </h3>
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                  <th className="pb-2 pr-3 font-semibold">Product</th>
                  <th className="pb-2 pr-3 font-semibold">Quantity</th>
                  <th className="pb-2 pr-3 font-semibold">Unit Price</th>
                  <th className="pb-2 font-semibold">Line Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item, index) => (
                  <tr
                    className="border-b border-[#f2f5f2] text-[#33473b]"
                    key={`${item.productId}-${index}`}
                  >
                    <td className="py-2.5 pr-3 font-semibold">{item.name}</td>
                    <td className="py-2.5 pr-3">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2.5 pr-3">
                      {formatAdminMoney(item.unitPrice.amount, item.unitPrice.currency)}
                    </td>
                    <td className="py-2.5 font-semibold">
                      {formatAdminMoney(item.lineTotal.amount, item.lineTotal.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-3 flex justify-end text-[13px] font-bold text-[#1b3023]">
              Total:{" "}
              {formatAdminMoney(
                selectedOrder.pricing.total.amount,
                selectedOrder.pricing.currency,
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[#edf1ed] pt-4">
              <StatusUpdateControl
                order={selectedOrder}
                isBusy={updatingOrderId === selectedOrder.id}
                onUpdate={(status) => void handleStatusUpdate(selectedOrder, status)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatusUpdateControl({
  order,
  isBusy,
  onUpdate,
}: {
  order: OrderRecord
  isBusy: boolean
  onUpdate: (status: ManagerOrderStatus) => void
}) {
  const [nextStatus, setNextStatus] = useState<ManagerOrderStatus | "">("")
  const transitions = ALLOWED_TRANSITIONS[currentStatusKey(order.orderStatus)]

  if (transitions.length === 0) {
    return (
      <span className="text-[11px] font-medium text-[#87978c]">
        No further status changes available.
      </span>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="New order status"
        className="rounded-lg border border-[#e4ebe4] bg-white px-3 py-2 text-[11px] font-semibold text-[#33473b] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
        disabled={isBusy}
        onChange={(event) =>
          setNextStatus(event.target.value as ManagerOrderStatus | "")
        }
        value={nextStatus}
      >
        <option value="">Select new status...</option>
        {transitions.map((status) => (
          <option
            disabled={status === "delivered" && order.paymentStatus !== "paid"}
            key={status}
            value={status}
          >
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      <button
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
        disabled={!nextStatus || isBusy}
        onClick={() => {
          if (nextStatus) {
            onUpdate(nextStatus)
            setNextStatus("")
          }
        }}
        type="button"
      >
        {isBusy && <LoaderCircle aria-hidden="true" className="animate-spin" size={12} />}
        Save Status
      </button>
    </div>
  )
}
