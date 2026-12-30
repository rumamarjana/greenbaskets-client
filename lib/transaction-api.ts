import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export type AdminTransaction = {
  id: string
  transactionId: string
  orderId: string
  customer: string
  customerEmail: string | null
  amount: string
  currency: string
  paymentMethod: string
  status: string
  createdAt: string
}

export type TransactionPagination = {
  page: number
  limit: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export type TransactionPage = {
  items: AdminTransaction[]
  pagination: TransactionPagination
}

export type TransactionQuery = {
  q?: string
  status?: string
  page?: number
  limit?: number
}

export const TRANSACTION_STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "succeeded", label: "Success" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
] as const

export function transactionStatusLabel(status: string): string {
  switch (status) {
    case "succeeded":
      return "Success"
    case "requires_payment":
    case "processing":
    case "pending":
      return "Pending"
    case "failed":
      return "Failed"
    case "refunded":
    case "partially_refunded":
      return "Refunded"
    default:
      return status
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
  }
}

export function transactionStatusTone(status: string): string {
  switch (transactionStatusLabel(status)) {
    case "Success":
      return "bg-[#e6f7eb] text-[#15803d]"
    case "Pending":
      return "bg-[#fff3e0] text-[#c2660a]"
    case "Failed":
      return "bg-[#feecec] text-[#dc2626]"
    case "Refunded":
      return "bg-[#edf2ff] text-[#4338ca]"
    default:
      return "bg-[#edf2ed] text-[#55685c]"
  }
}

export function formatTransactionDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value || "—"
  }
  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0
}

function toTransaction(value: unknown): AdminTransaction | null {
  const record = asRecord(value)
  const id = asString(record?.id)
  const orderId = asString(record?.orderId)
  const amount = asString(record?.amount)
  if (!record || !id || !orderId || !amount) {
    return null
  }
  return {
    id,
    transactionId: asString(record.transactionId) || id,
    orderId,
    customer: asString(record.customer) || "Unknown customer",
    customerEmail:
      typeof record.customerEmail === "string" && record.customerEmail.trim()
        ? record.customerEmail
        : null,
    amount,
    currency: asString(record.currency) || "BDT",
    paymentMethod: asString(record.paymentMethod) || "Online Payment",
    status: asString(record.status) || "pending",
    createdAt: asString(record.createdAt),
  }
}

function toPagination(value: unknown, page: number, limit: number): TransactionPagination {
  const record = asRecord(value)
  const totalItems = asCount(record?.totalItems)
  const totalPages = asCount(record?.totalPages)
  return {
    page: asCount(record?.page) || page,
    limit: asCount(record?.limit) || limit,
    totalItems,
    totalPages: totalPages || Math.ceil(totalItems / limit),
    hasNext: record?.hasNext === true,
    hasPrevious: record?.hasPrevious === true,
  }
}

/** Fetches the admin-only paginated transaction list from MongoDB-backed API. */
export async function fetchAdminTransactions(
  query: TransactionQuery = {},
): Promise<TransactionPage> {
  const params = new URLSearchParams()
  const q = query.q?.trim()
  if (q) params.set("q", q)
  if (query.status && query.status !== "all") params.set("status", query.status)
  const page = Math.max(1, Math.trunc(query.page ?? 1))
  const limit = Math.min(100, Math.max(1, Math.trunc(query.limit ?? 10)))
  params.set("page", String(page))
  params.set("limit", String(limit))

  const data = asRecord(
    await requestJson(`/admin/transactions?${params.toString()}`),
  )
  if (!data || !Array.isArray(data.items)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid transactions response.",
    )
  }

  const items = data.items
    .map(toTransaction)
    .filter((item): item is AdminTransaction => item !== null)

  return {
    items,
    pagination: toPagination(data.pagination, page, limit),
  }
}
