import assert from "node:assert/strict"
import test from "node:test"

import { buildShopProductsQuery } from "../lib/product-api.ts"
import {
  buildDonutSegments,
  filterStoreProducts,
  ORDER_STATUS_SEGMENTS,
  SHOP_STORES,
  STORE_PRODUCTS,
  STORE_STATS,
} from "../lib/store-data.ts"

test("SHOP_STORES maps the three store names to their store IDs for filtering", () => {
  assert.deepEqual(SHOP_STORES, [
    { id: "6b2c2317e7999152bc8886e3", name: "Fresh Mart" },
    { id: "6b2c2317e7999152bc8886e4", name: "Daily Grocery" },
    { id: "6b2c2317e7999152bc8886e5", name: "Green Valley Super Shop" },
  ])
  for (const store of SHOP_STORES) {
    assert.equal(
      buildShopProductsQuery({ storeId: store.id }),
      `?storeId=${store.id}`,
    )
  }
})

test("store stats match the eight dashboard metric cards", () => {
  assert.equal(STORE_STATS.length, 8)
  assert.equal(STORE_STATS.find((stat) => stat.id === "total-orders")?.value, "845")
  assert.equal(STORE_STATS.find((stat) => stat.id === "total-sales")?.value, "$45,780")
})

test("filterStoreProducts matches name, id, stock, unit, and price", () => {
  assert.equal(filterStoreProducts(STORE_PRODUCTS, "").length, STORE_PRODUCTS.length)
  assert.deepEqual(
    filterStoreProducts(STORE_PRODUCTS, "apple").map((product) => product.id),
    ["PRD-101"],
  )
  assert.equal(filterStoreProducts(STORE_PRODUCTS, "PRD-103").length, 1)
  assert.equal(filterStoreProducts(STORE_PRODUCTS, "120").length, 1)
  assert.equal(filterStoreProducts(STORE_PRODUCTS, "kg").length, STORE_PRODUCTS.length)
  assert.equal(filterStoreProducts(STORE_PRODUCTS, "missing").length, 0)
})

test("buildDonutSegments covers the full circle without gaps", () => {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const total = ORDER_STATUS_SEGMENTS.reduce((sum, item) => sum + item.value, 0)
  assert.equal(total, 845)

  const arcs = buildDonutSegments(ORDER_STATUS_SEGMENTS, radius)
  assert.equal(arcs.length, ORDER_STATUS_SEGMENTS.length)

  const covered = arcs.reduce((sum, arc) => sum + Number(arc.dashArray.split(" ")[0]), 0)
  assert.ok(Math.abs(covered - circumference) < 0.1)
  assert.equal(arcs[0]?.dashOffset, 0)
  assert.ok((arcs[1]?.dashOffset ?? 0) < 0)
})
