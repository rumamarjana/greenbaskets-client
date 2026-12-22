import assert from "node:assert/strict"
import test from "node:test"

import { slugifyCategoryName } from "../lib/category-api.ts"

test("slugifyCategoryName produces URL-safe slugs", () => {
  assert.equal(slugifyCategoryName("Fresh Produce"), "fresh-produce")
  assert.equal(slugifyCategoryName("Dairy & Eggs"), "dairy-and-eggs")
  assert.equal(slugifyCategoryName("  Organic  Fruits!  "), "organic-fruits")
  assert.equal(slugifyCategoryName("Bakery"), "bakery")
})
