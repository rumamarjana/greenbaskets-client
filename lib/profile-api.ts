import { DashboardApiError, requestJson } from "./dashboard-api.ts"

export { DashboardApiError }

export type ProfileRoleDetails = {
  roleLabel: string
  dashboardPath: string
  scope?: string
  store?: { id: string; name: string; status: string } | null
  totalOrders?: number
}

export type UserProfile = {
  id: string
  name: string
  email: string
  photoUrl: string | null
  role: "ADMIN" | "CUSTOMER" | "STORE_MANAGER"
  isActive: boolean
  createdAt: string
  roleDetails: ProfileRoleDetails
}

export type UpdateProfileInput = {
  name?: string
  email?: string
  photoUrl?: string | null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asProfile(value: unknown): UserProfile | null {
  const record = asRecord(value)
  const roleDetails = asRecord(record?.roleDetails)
  const role = asString(record?.role)
  if (
    !record ||
    !asString(record.id) ||
    (role !== "ADMIN" && role !== "CUSTOMER" && role !== "STORE_MANAGER") ||
    !roleDetails ||
    !asString(roleDetails.roleLabel) ||
    !asString(roleDetails.dashboardPath)
  ) {
    return null
  }
  const store = asRecord(roleDetails.store)
  return {
    id: asString(record.id),
    name: asString(record.name),
    email: asString(record.email),
    photoUrl: asString(record.photoUrl) || null,
    role,
    isActive: record.isActive !== false,
    createdAt: asString(record.createdAt),
    roleDetails: {
      roleLabel: asString(roleDetails.roleLabel),
      dashboardPath: asString(roleDetails.dashboardPath),
      ...(asString(roleDetails.scope) ? { scope: asString(roleDetails.scope) } : {}),
      ...(store
        ? {
            store: {
              id: asString(store.id),
              name: asString(store.name),
              status: asString(store.status),
            },
          }
        : roleDetails.store === null
          ? { store: null }
          : {}),
      ...(typeof roleDetails.totalOrders === "number"
        ? { totalOrders: roleDetails.totalOrders }
        : {}),
    },
  }
}

/** Returns a validation message for profile form input, or null when valid. */
export function validateProfileInput(input: UpdateProfileInput): string | null {
  if (
    input.name !== undefined &&
    (input.name.trim().length < 1 || input.name.trim().length > 100)
  ) {
    return "Name must be between 1 and 100 characters."
  }
  if (input.email !== undefined) {
    const email = input.email.trim()
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Enter a valid email address."
    }
  }
  if (input.photoUrl !== undefined && input.photoUrl !== null) {
    const value = input.photoUrl.trim()
    if (value.length > 2048) {
      return "Profile image URL is too long."
    }
    try {
      const url = new URL(value)
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return "Profile image URL must start with http:// or https://."
      }
    } catch {
      return "Enter a valid HTTP or HTTPS image URL."
    }
  }
  return null
}

export async function fetchOwnProfile(): Promise<UserProfile> {
  const data = await requestJson("/auth/me")
  const profile = asProfile(data)
  if (!profile) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid profile response.",
    )
  }
  return profile
}

export async function updateOwnProfile(
  input: UpdateProfileInput,
): Promise<UserProfile> {
  const validationError = validateProfileInput(input)
  if (validationError) {
    throw new DashboardApiError(0, "VALIDATION_ERROR", validationError)
  }
  const data = await requestJson("/auth/me", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  const profile = asProfile(data)
  if (!profile) {
    throw new DashboardApiError(
      0,
      "INVALID_RESPONSE",
      "The server returned an invalid updated profile.",
    )
  }
  return profile
}
