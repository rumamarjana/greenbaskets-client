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
