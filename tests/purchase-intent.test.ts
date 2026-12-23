import assert from "node:assert/strict"
import test from "node:test"

import {
  buildProductPurchaseHref,
  buildPurchaseSignInHref,
  getPostSignInDestination,
  readProductPurchaseIntent,
  readSignInPurchaseIntent,
  type PurchaseIntent,
} from "../lib/purchase-intent.ts"

test("purchase intent survives sign-in and returns to the product with the action", () => {
  const intent: PurchaseIntent = {
    productId: "fresh/fruit",
    action: "buy-now",
    quantity: 3,
  }
  const signInUrl = new URL(
    buildPurchaseSignInHref(intent),
    "https://greenbasket.test",
  )

  assert.deepEqual(readSignInPurchaseIntent(signInUrl.searchParams), intent)
  assert.equal(
    buildProductPurchaseHref(intent),
    "/products/fresh%2Ffruit?purchaseAction=buy-now&quantity=3",
  )
  assert.deepEqual(
    readProductPurchaseIntent(
      intent.productId,
      new URLSearchParams("purchaseAction=buy-now&quantity=3"),
    ),
    intent,
  )
  assert.equal(
    getPostSignInDestination("CUSTOMER", "/dashboard/customer", intent),
    buildProductPurchaseHref(intent),
  )
  assert.equal(
    getPostSignInDestination(
      "STORE_MANAGER",
      "/dashboard/store-manager",
      intent,
    ),
    "/dashboard/store-manager",
  )
  assert.equal(
    getPostSignInDestination("ADMIN", "/dashboard/admin", intent),
    "/dashboard/admin",
  )
})

test("purchase intent rejects unsupported actions and invalid quantities", () => {
  assert.equal(
    readSignInPurchaseIntent(
      new URLSearchParams("productId=milk&action=checkout&quantity=1"),
    ),
    null,
  )
  assert.equal(
    readSignInPurchaseIntent(
      new URLSearchParams("productId=milk&action=add-to-cart&quantity=100"),
    ),
    null,
  )
  assert.equal(
    readProductPurchaseIntent(
      "milk",
      new URLSearchParams("purchaseAction=add-to-cart&quantity=0"),
    ),
    null,
  )
})
