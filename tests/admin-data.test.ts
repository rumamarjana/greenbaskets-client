import assert from "node:assert/strict"
import test from "node:test"

import {
  filterTransactions,
  filterUsers,
  formatCompactCurrency,
  formatCurrency,
  RECENT_TRANSACTIONS,
  REVENUE_SERIES,
  buildChartGeometry,
} from "../lib/admin-data.ts"
import {
  ADMIN_NAV_ITEMS,
  CUSTOMER_NAV_ITEMS,
  STORE_MANAGER_NAV_ITEMS,
  getCanonicalDashboard,
  getNavItemsForRole,
  getRequiredRolesForPath,
  isPathAllowedForRole,
  isCustomerRole,
  normalizeRole,
} from "../lib/dashboard-roles.ts"

const sampleUsers = [
  {
    id: "USR-1001",
    name: "Fatemah Aster",
    email: "fatemah.aster@example.com",
    role: "CUSTOMER",
  },
  {
    id: "USR-1002",
    name: "Rahim Uddin",
    email: "rahim.uddin@example.com",
    role: "STORE_MANAGER",
  },
  {
    id: "USR-1006",
    name: "Karim Ahmed",
    email: "karim.ahmed@example.com",
    role: "ADMIN",
  },
]

test("filterTransactions matches id, order, customer, status, and amount", () => {
  assert.equal(filterTransactions(RECENT_TRANSACTIONS, "").length, RECENT_TRANSACTIONS.length)
  assert.deepEqual(
    filterTransactions(RECENT_TRANSACTIONS, "TXN-10291").map((item) => item.id),
    ["TXN-10291"],
  )
  assert.deepEqual(
    filterTransactions(RECENT_TRANSACTIONS, "ayesha").map((item) => item.id),
    ["TXN-10291"],
  )
  assert.deepEqual(
    filterTransactions(RECENT_TRANSACTIONS, "#ORD-7842").map((item) => item.id),
    ["TXN-10293"],
  )
  assert.equal(
    filterTransactions(RECENT_TRANSACTIONS, "pending").every(
      (item) => item.status === "Pending",
    ),
    true,
  )
  assert.equal(filterTransactions(RECENT_TRANSACTIONS, "72.50").length, 1)
  assert.equal(filterTransactions(RECENT_TRANSACTIONS, "missing").length, 0)
})

test("formatCurrency and formatCompactCurrency format display values", () => {
  assert.equal(formatCurrency(45), "$45.00")
  assert.equal(formatCurrency(29.99), "$29.99")
  assert.equal(formatCompactCurrency(0), "0")
  assert.equal(formatCompactCurrency(87230), "$87k")
})

test("buildChartGeometry plots points within the viewport and builds an area path", () => {
  const geometry = buildChartGeometry(REVENUE_SERIES["This Month"])
  assert.equal(geometry.points.length, 7)
  assert.equal(geometry.linePath.startsWith("M "), true)
  assert.equal(geometry.areaPath.endsWith(" Z"), true)
  assert.deepEqual(
    geometry.ticks.map((tick) => tick.label),
    ["0", "$25k", "$50k", "$75k", "$100k"],
  )

  for (const point of geometry.points) {
    assert.ok(point.x >= 42 && point.x <= 370)
    assert.ok(point.y >= 14 && point.y <= geometry.baselineY)
  }

  const peak = geometry.points.reduce((best, point) =>
    point.value > best.value ? point : best,
  )
  assert.equal(peak.label, "Sat")
  assert.equal(
    geometry.points.every((point) => point.y >= peak.y),
    true,
  )
})

test("filterUsers matches id, name, email, and role", () => {
  assert.equal(filterUsers(sampleUsers, "").length, sampleUsers.length)
  assert.deepEqual(
    filterUsers(sampleUsers, "rahim").map((user) => user.id),
    ["USR-1002"],
  )
  assert.equal(
    filterUsers(sampleUsers, "STORE_MANAGER").every(
      (user) => user.role === "STORE_MANAGER",
    ),
    true,
  )
  assert.equal(filterUsers(sampleUsers, "nobody").length, 0)
})

test("normalizeRole and canonical dashboard mapping follow the documented roles", () => {
  assert.equal(normalizeRole("ADMIN"), "ADMIN")
  assert.equal(normalizeRole("admin"), "ADMIN")
  assert.equal(normalizeRole("STORE_MANAGER"), "STORE_MANAGER")
  assert.equal(normalizeRole("storeManager"), "STORE_MANAGER")
  assert.equal(normalizeRole("CUSTOMER"), "CUSTOMER")
  assert.equal(normalizeRole("customer"), "CUSTOMER")
  assert.equal(normalizeRole("DELIVERY_PERSON"), "CUSTOMER")
  assert.equal(isCustomerRole("CUSTOMER"), true)
  assert.equal(isCustomerRole("customer"), true)
  assert.equal(isCustomerRole("DELIVERY_PERSON"), false)
  assert.equal(normalizeRole("unknown"), null)
  assert.equal(normalizeRole(null), null)

  assert.equal(getCanonicalDashboard("ADMIN"), "/dashboard/admin")
  assert.equal(getCanonicalDashboard("STORE_MANAGER"), "/dashboard/store-manager")
  assert.equal(getCanonicalDashboard("CUSTOMER"), "/dashboard/customer")
})

test("dashboard paths resolve required roles including sub-routes", () => {
  assert.deepEqual(getRequiredRolesForPath("/dashboard/admin"), ["ADMIN"])
  assert.deepEqual(getRequiredRolesForPath("/dashboard/admin/store-managers"), ["ADMIN"])
  assert.deepEqual(getRequiredRolesForPath("/dashboard/store-manager/my-store"), ["STORE_MANAGER"])
  assert.deepEqual(getRequiredRolesForPath("/dashboard/customer/my-orders"), [
    "CUSTOMER",
    "DELIVERY_PERSON",
  ])
  assert.equal(getRequiredRolesForPath("/somewhere-else"), null)

  assert.equal(isPathAllowedForRole("ADMIN", "/dashboard/admin/profile"), true)
  assert.equal(isPathAllowedForRole("STORE_MANAGER", "/dashboard/admin"), false)
  assert.equal(isPathAllowedForRole("CUSTOMER", "/dashboard/store-manager"), false)
  assert.equal(isPathAllowedForRole("ADMIN", "/dashboard/customer"), false)
})

test("each role only receives its own navigation links", () => {
  assert.deepEqual(getNavItemsForRole("ADMIN"), ADMIN_NAV_ITEMS)
  assert.deepEqual(getNavItemsForRole("STORE_MANAGER"), STORE_MANAGER_NAV_ITEMS)
  assert.deepEqual(getNavItemsForRole("CUSTOMER"), CUSTOMER_NAV_ITEMS)
  assert.equal(
    ADMIN_NAV_ITEMS.some((item) => item.href.startsWith("/dashboard/store-manager/")),
    false,
  )
  assert.equal(
    STORE_MANAGER_NAV_ITEMS.some((item) => item.href.startsWith("/dashboard/admin/")),
    false,
  )
  assert.equal(
    CUSTOMER_NAV_ITEMS.some((item) => item.href.startsWith("/dashboard/admin/")),
    false,
  )
  assert.equal(
    CUSTOMER_NAV_ITEMS.some(
      (item) => item.label === "My Cart" && item.href === "/cart",
    ),
    true,
  )
})
