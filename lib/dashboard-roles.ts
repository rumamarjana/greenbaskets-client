export type UserRole = "ADMIN" | "STORE_MANAGER" | "CUSTOMER" | "DELIVERY_PERSON"
export type AssignableRole = "ADMIN" | "STORE_MANAGER" | "CUSTOMER"

export type DashboardNavItem = {
  label: string
  href: string
  icon: "dashboard" | "store" | "transactions" | "profile" | "box" | "plus" | "orders" | "cart"
}

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  ADMIN: "/dashboard/admin",
  STORE_MANAGER: "/dashboard/store-manager",
  CUSTOMER: "/dashboard/customer",
  DELIVERY_PERSON: "/dashboard/customer",
}

export const DASHBOARD_PATH_ALLOWED_ROLES: Record<string, readonly UserRole[]> = {
  "/dashboard/admin": ["ADMIN"],
  "/dashboard": ["ADMIN"],
  "/dashboard/store-manager": ["STORE_MANAGER"],
  "/store-manager": ["STORE_MANAGER"],
  "/dashboard/customer": ["CUSTOMER", "DELIVERY_PERSON"],
  "/customer": ["CUSTOMER", "DELIVERY_PERSON"],
}

export const ADMIN_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", href: "/dashboard/admin", icon: "dashboard" },
  { label: "Store Managers", href: "/dashboard/admin/store-managers", icon: "store" },
  { label: "Categories", href: "/dashboard/admin/categories", icon: "box" },
  { label: "Transactions", href: "/dashboard/admin/transactions", icon: "transactions" },
  { label: "Profile", href: "/dashboard/admin/profile", icon: "profile" },
]

export const STORE_MANAGER_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", href: "/dashboard/store-manager", icon: "dashboard" },
  { label: "My Store", href: "/dashboard/store-manager/my-store", icon: "store" },
  { label: "Add Products", href: "/dashboard/store-manager/add-products", icon: "plus" },
  { label: "Manage Orders", href: "/dashboard/store-manager/manage-orders", icon: "orders" },
  { label: "Profile", href: "/dashboard/store-manager/profile", icon: "profile" },
]

export const CUSTOMER_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", href: "/dashboard/customer", icon: "dashboard" },
  { label: "My Orders", href: "/dashboard/customer/my-orders", icon: "orders" },
  { label: "My Cart", href: "/cart", icon: "cart" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "profile" },
]

export function normalizeRole(role: string | null | undefined): UserRole | null {
  switch (role) {
    case "ADMIN":
    case "admin":
      return "ADMIN"
    case "STORE_MANAGER":
    case "storeManager":
      return "STORE_MANAGER"
    case "CUSTOMER":
    case "customer":
    case "DELIVERY_PERSON":
    case "deliveryPerson":
      return "CUSTOMER"
    default:
      return null
  }
}

export function isCustomerRole(role: string | null | undefined): boolean {
  return role === "CUSTOMER" || role === "customer"
}

export function getCanonicalDashboard(role: UserRole): string {
  return ROLE_DASHBOARD_PATHS[role]
}

export function getRequiredRolesForPath(
  rawPath: string,
): readonly UserRole[] | null {
  const normalized = rawPath.trim().replace(/\/+$/, "") || "/"
  if (DASHBOARD_PATH_ALLOWED_ROLES[normalized]) {
    return DASHBOARD_PATH_ALLOWED_ROLES[normalized]
  }

  const matchingPrefixes = Object.keys(DASHBOARD_PATH_ALLOWED_ROLES)
    .filter((prefix) => normalized.startsWith(`${prefix}/`))
    .sort((a, b) => b.length - a.length)

  return matchingPrefixes.length > 0
    ? DASHBOARD_PATH_ALLOWED_ROLES[matchingPrefixes[0]] ?? null
    : null
}

export function isPathAllowedForRole(role: UserRole, path: string): boolean {
  const allowed = getRequiredRolesForPath(path)
  return allowed ? allowed.includes(role) : false
}

export function getNavItemsForRole(role: UserRole): DashboardNavItem[] {
  switch (role) {
    case "ADMIN":
      return ADMIN_NAV_ITEMS
    case "STORE_MANAGER":
      return STORE_MANAGER_NAV_ITEMS
    case "CUSTOMER":
    case "DELIVERY_PERSON":
      return CUSTOMER_NAV_ITEMS
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "Admin"
    case "STORE_MANAGER":
      return "Store Manager"
    case "CUSTOMER":
    case "DELIVERY_PERSON":
      return "Customer"
  }
}
