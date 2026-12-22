import assert from "node:assert/strict"
import test from "node:test"

import {
  CUSTOMER_STATS,
  filterCustomerOrders,
  RECENT_CUSTOMER_ORDERS,
} from "../lib/customer-data.ts"

test("customer stats match the four order summary cards", () => {
  assert.equal(CUSTOMER_STATS.length, 4)
  assert.deepEqual(
    CUSTOMER_STATS.map((stat) => stat.value),
    ["5", "1", "3", "1"],
  )
  assert.equal(CUSTOMER_STATS[3]?.tone, "red")
})

test("filterCustomerOrders matches order id, date, amount, and statuses", () => {
  assert.equal(
    filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "").length,
    RECENT_CUSTOMER_ORDERS.length,
  )
  assert.deepEqual(
    filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "#ORD-7845").map((order) => order.id),
    ["#ORD-7845"],
  )
  assert.equal(filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "32.50").length, 1)
  assert.equal(filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "Dec 19").length, 1)
  assert.equal(
    filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "Delivered").every(
      (order) => order.orderStatus === "Delivered",
    ),
    true,
  )
  assert.equal(
    filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "Paid").every(
      (order) => order.paymentStatus === "Paid",
    ),
    true,
  )
  assert.equal(filterCustomerOrders(RECENT_CUSTOMER_ORDERS, "missing").length, 0)
})
