import assert from "node:assert/strict"
import test from "node:test"

import {
  assignUserRole,
  buildChartGeometry,
  filterTransactions,
  filterUsers,
  formatCompactCurrency,
  formatCurrency,
  INITIAL_ADMIN_USERS,
  RECENT_TRANSACTIONS,
  REVENUE_SERIES,
} from "../lib/admin-data.ts"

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
  assert.equal(filterUsers(INITIAL_ADMIN_USERS, "").length, INITIAL_ADMIN_USERS.length)
  assert.deepEqual(
    filterUsers(INITIAL_ADMIN_USERS, "rahim").map((user) => user.id),
    ["USR-1002"],
  )
  assert.equal(
    filterUsers(INITIAL_ADMIN_USERS, "STORE_MANAGER").every(
      (user) => user.role === "STORE_MANAGER",
    ),
    true,
  )
  assert.equal(filterUsers(INITIAL_ADMIN_USERS, "nobody").length, 0)
})

test("assignUserRole changes only the targeted user and is immutable", () => {
  const updated = assignUserRole(INITIAL_ADMIN_USERS, "USR-1001", "STORE_MANAGER")
  assert.equal(
    updated.find((user) => user.id === "USR-1001")?.role,
    "STORE_MANAGER",
  )
  assert.equal(
    INITIAL_ADMIN_USERS.find((user) => user.id === "USR-1001")?.role,
    "CUSTOMER",
  )
  assert.equal(
    updated.filter((user) => user.id !== "USR-1001").every((user, index) =>
      user ===
      INITIAL_ADMIN_USERS.filter((candidate) => candidate.id !== "USR-1001")[index],
    ),
    true,
  )

  const unchanged = assignUserRole(updated, "USR-1001", "STORE_MANAGER")
  assert.equal(unchanged, updated)
  assert.equal(
    assignUserRole(updated, "USR-9999", "ADMIN").length,
    updated.length,
  )
})
