import {
  normalizeRole,
  type AssignableRole,
  type UserRole,
} from "./dashboard-roles.ts"

export type DashboardAccess = {
  role: UserRole
  dashboardPath: string
}

export type ManagedUser = {
  id: string
  name: string
  email: string
  createdAt: string
  role: AssignableRole
  isActive: boolean
  assignedStoreId?: string | null
}

export type StoreOption = {
  id: string
  name: string
  status?: string | null
}

export type ManagerStoreAssignment = {
  userId: string
  name: string
  assignedStoreId: string | null
  assignedStoreName: string | null
}

export type AdminMoney = {
  amount: string
  currency: string
}

export type AdminOrderSummary = {
  id: string
  userId: string
  customer?: {
    userId?: string
    name?: string
    email?: string
  }
  storeId: string
  orderStatus: string
  paymentStatus: string
  pricing: {
    subtotal: AdminMoney
    total: AdminMoney
    currency: string
  }
  itemCount: number
  createdAt: string
  updatedAt: string
}

export type AdminMonthlyPoint = {
  month: string
  label: string
  revenue: AdminMoney
  orders: number
}

export type AdminOrderStatusCount = {
  status: string
  count: number
}

export type AdminTopProduct = {
  productId: string
  name: string
  unitsSold: number
  revenue: AdminMoney
}

export type AdminOverview = {
  totalUsers: number
  customers: number
  storeManagers: number
  activeStores: number
  products: number
  orders: number
  confirmedOrders: number
  successfulPaymentRevenue: AdminMoney
  revenueByCurrency: AdminMoney[]
  latestOrders: AdminOrderSummary[]
  monthlyTrend: AdminMonthlyPoint[]
  orderStatusBreakdown: AdminOrderStatusCount[]
  topProducts: AdminTopProduct[]
}

export type StoreMoney = {
  amount: string
  currency: string
}

export type StoreProductSummary = {
  id: string
  name: string
  price: StoreMoney
  unit: string
  stock: number
  image: string | null
}

export type StoreOrderStatusCount = {
  status: string
  count: number
}

export type StoreOverview = {
  storeId: string | null
  storeName: string | null
  totalProducts: number
  availableProducts: number
  lowStockProducts: number
  outOfStockProducts: number
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  totalSales: StoreMoney
  salesByCurrency: StoreMoney[]
  orderStatusBreakdown: StoreOrderStatusCount[]
  products: StoreProductSummary[]
}

export type CustomerMoney = {
  amount: string
  currency: string
}

export type CustomerOrderSummary = {
  id: string
  storeId: string
  orderStatus: string
  paymentStatus: string
  total: CustomerMoney
  itemCount: number
  createdAt: string
  updatedAt: string
}

export type CustomerOverview = {
  totalOrders: number
  totalSpending: CustomerMoney
  spendingByCurrency: CustomerMoney[]
  pendingOrders: number
  deliveredOrders: number
  recentOrders: CustomerOrderSummary[]
}

export class DashboardApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "DashboardApiError"
    this.status = status
    this.code = code
  }
}

function getServerUrl(): string {
  const url = process.env.NEXT_PUBLIC_SERVER_URL
  if (!url) {
    throw new DashboardApiError(
      0,
      "NOT_CONFIGURED",
      "NEXT_PUBLIC_SERVER_URL is not configured.",
    )
  }
  return url.replace(/\/+$/, "")
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function asMoney(value: unknown): AdminMoney {
  const record = asRecord(value)
  return {
    amount: asString(record?.amount),
    currency: asString(record?.currency) || "BDT",
  }
}

function asAdminOrder(value: unknown): AdminOrderSummary | null {
  const record = asRecord(value)
  if (!record) return null
  const pricing = asRecord(record.pricing) ?? {}
  const customer = asRecord(record.customer)
  return {
    id: asString(record.id),
    userId: asString(record.userId),
    ...(customer
      ? {
          customer: {
            userId: asString(customer.userId),
            name: asString(customer.name),
            email: asString(customer.email),
          },
        }
      : {}),
    storeId: asString(record.storeId),
    orderStatus: asString(record.orderStatus),
    paymentStatus: asString(record.paymentStatus),
    pricing: {
      subtotal: asMoney(pricing.subtotal),
      total: asMoney(pricing.total),
      currency: asString(pricing.currency) || "BDT",
    },
    itemCount: asCount(record.itemCount),
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

function asMonthlyPoint(value: unknown): AdminMonthlyPoint | null {
  const record = asRecord(value)
  if (!record || !asString(record.month) || !asString(record.label)) return null
  return {
    month: asString(record.month),
    label: asString(record.label),
    revenue: asMoney(record.revenue),
    orders: asCount(record.orders),
  }
}

function asOrderStatusCount(value: unknown): AdminOrderStatusCount | null {
  const record = asRecord(value)
  if (!record || !asString(record.status)) return null
  return { status: asString(record.status), count: asCount(record.count) }
}

function asTopProduct(value: unknown): AdminTopProduct | null {
  const record = asRecord(value)
  if (!record || !asString(record.name)) return null
  return {
    productId: asString(record.productId),
    name: asString(record.name),
    unitsSold: asCount(record.unitsSold),
    revenue: asMoney(record.revenue),
  }
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const data = asRecord(await requestJson("/admin/overview"))
  if (
    !data ||
    !Array.isArray(data.latestOrders) ||
    !Array.isArray(data.monthlyTrend) ||
    !Array.isArray(data.orderStatusBreakdown) ||
    !Array.isArray(data.topProducts) ||
    !Array.isArray(data.revenueByCurrency)
  ) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid admin overview response.",
    )
  }

  return {
    totalUsers: asCount(data.totalUsers),
    customers: asCount(data.customers),
    storeManagers: asCount(data.storeManagers),
    activeStores: asCount(data.activeStores),
    products: asCount(data.products),
    orders: asCount(data.orders),
    confirmedOrders: asCount(data.confirmedOrders),
    successfulPaymentRevenue: asMoney(data.successfulPaymentRevenue),
    revenueByCurrency: data.revenueByCurrency.map(asMoney),
    latestOrders: data.latestOrders
      .map(asAdminOrder)
      .filter((order): order is AdminOrderSummary => order !== null),
    monthlyTrend: data.monthlyTrend
      .map(asMonthlyPoint)
      .filter((point): point is AdminMonthlyPoint => point !== null),
    orderStatusBreakdown: data.orderStatusBreakdown
      .map(asOrderStatusCount)
      .filter((entry): entry is AdminOrderStatusCount => entry !== null),
    topProducts: data.topProducts
      .map(asTopProduct)
      .filter((product): product is AdminTopProduct => product !== null),
  }
}

function asStoreProduct(value: unknown): StoreProductSummary | null {
  const record = asRecord(value)
  if (!record || !asString(record.id)) return null
  return {
    id: asString(record.id),
    name: asString(record.name),
    price: asMoney(record.price),
    unit: asString(record.unit),
    stock: asCount(record.stock),
    image: typeof record.image === "string" && record.image.length > 0
      ? record.image
      : null,
  }
}

function asStoreStatusCount(value: unknown): StoreOrderStatusCount | null {
  const record = asRecord(value)
  if (!record || !asString(record.status)) return null
  return { status: asString(record.status), count: asCount(record.count) }
}

export async function fetchStoreOverview(): Promise<StoreOverview> {
  const data = asRecord(await requestJson("/store-manager/overview"))
  if (
    !data ||
    !Array.isArray(data.products) ||
    !Array.isArray(data.orderStatusBreakdown) ||
    !Array.isArray(data.salesByCurrency)
  ) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store overview response.",
    )
  }

  return {
    storeId: typeof data.storeId === "string" ? data.storeId : null,
    storeName: typeof data.storeName === "string" ? data.storeName : null,
    totalProducts: asCount(data.totalProducts),
    availableProducts: asCount(data.availableProducts),
    lowStockProducts: asCount(data.lowStockProducts),
    outOfStockProducts: asCount(data.outOfStockProducts),
    totalOrders: asCount(data.totalOrders),
    pendingOrders: asCount(data.pendingOrders),
    completedOrders: asCount(data.completedOrders),
    totalSales: asMoney(data.totalSales),
    salesByCurrency: data.salesByCurrency.map(asMoney),
    orderStatusBreakdown: data.orderStatusBreakdown
      .map(asStoreStatusCount)
      .filter((entry): entry is StoreOrderStatusCount => entry !== null),
    products: data.products
      .map(asStoreProduct)
      .filter((product): product is StoreProductSummary => product !== null),
  }
}

function asCustomerOrder(value: unknown): CustomerOrderSummary | null {
  const record = asRecord(value)
  if (!record || !asString(record.id)) return null
  return {
    id: asString(record.id),
    storeId: asString(record.storeId),
    orderStatus: asString(record.orderStatus),
    paymentStatus: asString(record.paymentStatus),
    total: asMoney(record.total),
    itemCount: asCount(record.itemCount),
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  }
}

export async function fetchCustomerOverview(): Promise<CustomerOverview> {
  const data = asRecord(await requestJson("/customer/overview"))
  if (
    !data ||
    !Array.isArray(data.spendingByCurrency) ||
    !Array.isArray(data.recentOrders)
  ) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid customer overview response.",
    )
  }

  return {
    totalOrders: asCount(data.totalOrders),
    totalSpending: asMoney(data.totalSpending),
    spendingByCurrency: data.spendingByCurrency.map(asMoney),
    pendingOrders: asCount(data.pendingOrders),
    deliveredOrders: asCount(data.deliveredOrders),
    recentOrders: data.recentOrders
      .map(asCustomerOrder)
      .filter((order): order is CustomerOrderSummary => order !== null),
  }
}

/** Sends an authenticated API request and returns the full JSON payload. */
export async function requestPayload(
  path: string,
  init?: RequestInit,
): Promise<Record<string, unknown> | null> {
  let response: Response
  try {
    response = await fetch(`${getServerUrl()}/api/v1${path}`, {
      credentials: "include",
      ...init,
    })
  } catch {
    throw new DashboardApiError(
      0,
      "NETWORK_ERROR",
      "Could not reach the GreenBasket server.",
    )
  }

  const payload = asRecord(await response.json().catch(() => null))
  const error = asRecord(payload?.error)

  if (!response.ok) {
    throw new DashboardApiError(
      response.status,
      asString(error?.code) || "REQUEST_FAILED",
      asString(error?.message) || "The request could not be completed.",
    )
  }

  return payload
}

export async function requestJson(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const payload = await requestPayload(path, init)
  return payload?.data ?? null
}

export async function fetchDashboardAccess(path?: string): Promise<DashboardAccess> {
  const query = path ? `?path=${encodeURIComponent(path)}` : ""
  const data = asRecord(await requestJson(`/auth/dashboard${query}`))
  const role = normalizeRole(asString(data?.role))
  const dashboardPath = asString(data?.dashboardPath)

  if (!role || !dashboardPath) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid dashboard response.",
    )
  }

  return { role, dashboardPath }
}

function toManagedUser(value: unknown): ManagedUser | null {
  const record = asRecord(value)
  if (!record) {
    return null
  }
  const role = asString(record.role)
  if (role !== "ADMIN" && role !== "STORE_MANAGER" && role !== "CUSTOMER") {
    return null
  }
  return {
    id: asString(record.id),
    name: asString(record.name),
    email: asString(record.email),
    createdAt: asString(record.createdAt),
    role,
    isActive: record.isActive !== false,
    assignedStoreId:
      typeof record.assignedStoreId === "string"
        ? record.assignedStoreId
        : null,
  }
}

function toStoreOption(value: unknown): StoreOption | null {
  const record = asRecord(value)
  const id = asString(record?.id)
  const name = asString(record?.name)
  if (!record || !id || !name) {
    return null
  }
  return {
    id,
    name,
    status: typeof record.status === "string" ? record.status : null,
  }
}

export async function fetchManagedUsers(): Promise<ManagedUser[]> {
  const data = await requestJson("/auth/users")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid user list.",
    )
  }
  return data.map(toManagedUser).filter((user): user is ManagedUser => user !== null)
}

export async function fetchStoreManagers(): Promise<ManagedUser[]> {
  const data = await requestJson("/auth/store-managers")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store manager list.",
    )
  }
  return data.map(toManagedUser).filter((user): user is ManagedUser => user !== null)
}

export async function setStoreManagerActive(
  userId: string,
  isActive: boolean,
): Promise<ManagedUser> {
  const data = await requestJson(`/auth/users/${encodeURIComponent(userId)}/status`, {
    headers: { "content-type": "application/json" },
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  })
  const user = toManagedUser(data)
  if (!user) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid user response.",
    )
  }
  return user
}

export async function assignManagedUserRole(
  userId: string,
  role: AssignableRole,
): Promise<ManagedUser> {
  const data = await requestJson(`/auth/users/${encodeURIComponent(userId)}/role`, {
    headers: { "content-type": "application/json" },
    method: "PATCH",
    body: JSON.stringify({ role }),
  })
  const user = toManagedUser(data)
  if (!user) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid user response.",
    )
  }
  return user
}

export async function fetchAssignableStores(): Promise<StoreOption[]> {
  const data = await requestJson("/auth/stores")
  if (!Array.isArray(data)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store list.",
    )
  }
  const stores = data.map(toStoreOption)
  if (stores.some((store) => store === null)) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store list.",
    )
  }
  return stores.filter((store): store is StoreOption => store !== null)
}

function toManagerStoreAssignment(value: unknown): ManagerStoreAssignment | null {
  const record = asRecord(value)
  if (!record) {
    return null
  }
  const userId = asString(record.userId)
  if (!userId) {
    return null
  }
  return {
    userId,
    name: asString(record.name),
    assignedStoreId:
      typeof record.assignedStoreId === "string" ? record.assignedStoreId : null,
    assignedStoreName:
      typeof record.assignedStoreName === "string"
        ? record.assignedStoreName
        : null,
  }
}

export async function assignManagerStore(
  userId: string,
  storeId: string | null,
): Promise<ManagerStoreAssignment> {
  const data = await requestJson(`/auth/users/${encodeURIComponent(userId)}/store`, {
    headers: { "content-type": "application/json" },
    method: "PATCH",
    body: JSON.stringify({ storeId }),
  })
  const assignment = toManagerStoreAssignment(data)
  if (!assignment) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid store assignment response.",
    )
  }
  return assignment
}
