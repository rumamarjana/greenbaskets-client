export type StatTone = "blue" | "green" | "purple" | "orange" | "teal"
export type StatIcon =
  | "users"
  | "store"
  | "orders"
  | "box"
  | "clock"
  | "check"
  | "dollar"

export type AdminStat = {
  id: string
  label: string
  value: string
  icon: StatIcon
  tone: StatTone
}

/** Display fixtures only — no API supplies these metrics yet. */
export const ADMIN_STATS: AdminStat[] = [
  {
    id: "total-customers",
    label: "Total Customers",
    value: "12,540",
    icon: "users",
    tone: "blue",
  },
  {
    id: "store-managers",
    label: "Store Managers",
    value: "48",
    icon: "store",
    tone: "green",
  },
  {
    id: "total-orders",
    label: "Total Orders",
    value: "35",
    icon: "orders",
    tone: "purple",
  },
  {
    id: "total-products",
    label: "Total Products",
    value: "8,320",
    icon: "box",
    tone: "orange",
  },
  {
    id: "all-orders",
    label: "Total Orders",
    value: "18,760",
    icon: "clock",
    tone: "orange",
  },
  {
    id: "pending-orders",
    label: "Pending Orders",
    value: "2,420",
    icon: "clock",
    tone: "orange",
  },
  {
    id: "delivered-orders",
    label: "Delivered Orders",
    value: "16,340",
    icon: "check",
    tone: "green",
  },
  {
    id: "total-revenue",
    label: "Total Revenue",
    value: "$87,230",
    icon: "dollar",
    tone: "teal",
  },
]

export type TransactionStatus = "Success" | "Pending" | "Failed"

export type Transaction = {
  id: string
  orderId: string
  customer: string
  amount: number
  status: TransactionStatus
}

/** Display fixtures only — not authoritative order or payment data. */
export const RECENT_TRANSACTIONS: Transaction[] = [
  {
    id: "TXN-10293",
    orderId: "#ORD-7842",
    customer: "Fatemah Aster",
    amount: 45.0,
    status: "Success",
  },
  {
    id: "TXN-10292",
    orderId: "#ORD-7841",
    customer: "Rahim Uddin",
    amount: 72.5,
    status: "Success",
  },
  {
    id: "TXN-10291",
    orderId: "#ORD-7840",
    customer: "Ayesha Khan",
    amount: 29.99,
    status: "Pending",
  },
  {
    id: "TXN-10290",
    orderId: "#ORD-7839",
    customer: "Hasan Mahmud",
    amount: 60.0,
    status: "Success",
  },
  {
    id: "TXN-10289",
    orderId: "#ORD-7838",
    customer: "Nusrat Jahan",
    amount: 18.75,
    status: "Pending",
  },
  {
    id: "TXN-10288",
    orderId: "#ORD-7837",
    customer: "Karim Ahmed",
    amount: 104.2,
    status: "Failed",
  },
]

export function filterTransactions(
  transactions: readonly Transaction[],
  query: string,
): Transaction[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return [...transactions]
  }

  return transactions.filter((transaction) =>
    [
      transaction.id,
      transaction.orderId,
      transaction.customer,
      transaction.status,
      transaction.amount.toFixed(2),
    ].some((field) => field.toLowerCase().includes(normalized)),
  )
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`
}

export type RevenuePeriod = "This Month" | "Last Month" | "This Week"

export type RevenuePoint = {
  label: string
  value: number
}

/** Display fixtures only — not authoritative revenue data. */
export const REVENUE_SERIES: Record<RevenuePeriod, RevenuePoint[]> = {
  "This Month": [
    { label: "Mon", value: 50000 },
    { label: "Tue", value: 40000 },
    { label: "Wed", value: 70000 },
    { label: "Thu", value: 60000 },
    { label: "Fri", value: 80000 },
    { label: "Sat", value: 87230 },
    { label: "Sun", value: 74000 },
  ],
  "Last Month": [
    { label: "Mon", value: 38000 },
    { label: "Tue", value: 46000 },
    { label: "Wed", value: 52000 },
    { label: "Thu", value: 49000 },
    { label: "Fri", value: 64000 },
    { label: "Sat", value: 71000 },
    { label: "Sun", value: 58000 },
  ],
  "This Week": [
    { label: "Mon", value: 12000 },
    { label: "Tue", value: 15500 },
    { label: "Wed", value: 11000 },
    { label: "Thu", value: 19000 },
    { label: "Fri", value: 22500 },
    { label: "Sat", value: 24800 },
    { label: "Sun", value: 21200 },
  ],
}

export const REVENUE_PERIODS: RevenuePeriod[] = [
  "This Month",
  "Last Month",
  "This Week",
]

export type ChartPoint = {
  x: number
  y: number
  label: string
  value: number
}

export type ChartGeometry = {
  linePath: string
  areaPath: string
  points: ChartPoint[]
  ticks: Array<{ label: string; y: number }>
  baselineY: number
}

export function formatCompactCurrency(value: number): string {
  if (value === 0) {
    return "0"
  }
  return `$${Math.round(value / 1000)}k`
}

export function buildChartGeometry(
  series: readonly RevenuePoint[],
  width = 380,
  height = 190,
  tickStep = 25000,
): ChartGeometry {
  const padding = { top: 14, right: 10, bottom: 26, left: 42 }
  const plotWidth = Math.max(1, width - padding.left - padding.right)
  const plotHeight = Math.max(1, height - padding.top - padding.bottom)
  const maxValue = Math.max(
    tickStep,
    Math.ceil(Math.max(0, ...series.map((point) => point.value)) / tickStep) *
      tickStep,
  )
  const baselineY = padding.top + plotHeight

  const points: ChartPoint[] = series.map((point, index) => ({
    x:
      padding.left +
      (series.length <= 1
        ? plotWidth / 2
        : (plotWidth * index) / (series.length - 1)),
    y: padding.top + plotHeight * (1 - point.value / maxValue),
    label: point.label,
    value: point.value,
  }))

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ")

  const first = points[0]
  const last = points[points.length - 1]
  const areaPath = first && last
    ? `${linePath} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
    : ""

  const ticks: Array<{ label: string; y: number }> = []
  for (let value = 0; value <= maxValue; value += tickStep) {
    ticks.push({
      label: formatCompactCurrency(value),
      y: padding.top + plotHeight * (1 - value / maxValue),
    })
  }

  return { linePath, areaPath, points, ticks, baselineY }
}

export type UserRole = "STORE_MANAGER" | "CUSTOMER" | "ADMIN"

export const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: "STORE_MANAGER", label: "Store Manager" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "ADMIN", label: "Admin" },
]

export type AdminUser = {
  id: string
  name: string
  email: string
  joined: string
  role: UserRole
}

/** Display fixtures only — role assignments here are local UI state. */
export const INITIAL_ADMIN_USERS: AdminUser[] = [
  {
    id: "USR-1001",
    name: "Fatemah Aster",
    email: "fatemah.aster@example.com",
    joined: "2026-01-12",
    role: "CUSTOMER",
  },
  {
    id: "USR-1002",
    name: "Rahim Uddin",
    email: "rahim.uddin@example.com",
    joined: "2026-02-03",
    role: "STORE_MANAGER",
  },
  {
    id: "USR-1003",
    name: "Ayesha Khan",
    email: "ayesha.khan@example.com",
    joined: "2026-03-19",
    role: "CUSTOMER",
  },
  {
    id: "USR-1004",
    name: "Hasan Mahmud",
    email: "hasan.mahmud@example.com",
    joined: "2026-04-08",
    role: "CUSTOMER",
  },
  {
    id: "USR-1005",
    name: "Nusrat Jahan",
    email: "nusrat.jahan@example.com",
    joined: "2026-05-21",
    role: "STORE_MANAGER",
  },
  {
    id: "USR-1006",
    name: "Karim Ahmed",
    email: "karim.ahmed@example.com",
    joined: "2026-06-02",
    role: "ADMIN",
  },
]

export function filterUsers(
  users: readonly AdminUser[],
  query: string,
): AdminUser[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return [...users]
  }

  return users.filter((user) =>
    [user.id, user.name, user.email, user.role].some((field) =>
      field.toLowerCase().includes(normalized),
    ),
  )
}

export function assignUserRole(
  users: AdminUser[],
  userId: string,
  role: UserRole,
): AdminUser[] {
  let changed = false
  const updated = users.map((user) => {
    if (user.id !== userId || user.role === role) {
      return user
    }
    changed = true
    return { ...user, role }
  })

  return changed ? updated : users
}
