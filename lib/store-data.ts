import type { AdminStat } from "./admin-data"

export type ShopStoreOption = {
  id: string
  name: string
}

/** Store options for the Shop filter, mapped to their MongoDB store IDs. */
export const SHOP_STORES: readonly ShopStoreOption[] = [
  { id: "6b2c2317e7999152bc8886e3", name: "Fresh Mart" },
  { id: "6b2c2317e7999152bc8886e4", name: "Daily Grocery" },
  { id: "6b2c2317e7999152bc8886e5", name: "Green Valley Super Shop" },
]

/** Display fixtures only — no API supplies these store metrics yet. */
export const STORE_STATS: AdminStat[] = [
  { id: "total-products", label: "Total Products", value: "120", icon: "box", tone: "green" },
  { id: "available-products", label: "Available Products", value: "98", icon: "check", tone: "teal" },
  { id: "low-stock", label: "Low Stock Products", value: "12", icon: "alert", tone: "orange" },
  { id: "out-of-stock", label: "Out of Stock Products", value: "10", icon: "x", tone: "purple" },
  { id: "total-orders", label: "Total Orders", value: "845", icon: "orders", tone: "blue" },
  { id: "pending-orders", label: "Pending Orders", value: "120", icon: "clock", tone: "orange" },
  { id: "completed-orders", label: "Completed Orders", value: "725", icon: "check", tone: "green" },
  { id: "total-sales", label: "Total Sales", value: "$45,780", icon: "dollar", tone: "purple" },
]

export type StoreProduct = {
  id: string
  name: string
  price: number
  unit: string
  stock: number
  image: string
}

/** Display fixtures only — not authoritative inventory data. */
export const STORE_PRODUCTS: StoreProduct[] = [
  { id: "PRD-101", name: "Fresh Apples", price: 2.5, unit: "kg", stock: 100, image: "/products/apple.svg" },
  { id: "PRD-102", name: "Tomato", price: 1.8, unit: "kg", stock: 75, image: "/products/tomato.svg" },
  { id: "PRD-103", name: "Potato", price: 1.5, unit: "kg", stock: 120, image: "/products/potato.svg" },
  { id: "PRD-104", name: "Carrot", price: 1.2, unit: "kg", stock: 42, image: "/products/carrot.svg" },
  { id: "PRD-105", name: "Banana", price: 0.9, unit: "kg", stock: 65, image: "/products/banana.svg" },
]

export function filterStoreProducts(
  products: readonly StoreProduct[],
  query: string,
): StoreProduct[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return [...products]
  }
  return products.filter((product) =>
    [product.id, product.name, product.unit, product.stock.toString(), product.price.toFixed(2)].some(
      (field) => field.toLowerCase().includes(normalized),
    ),
  )
}

export type DonutSegment = {
  label: string
  value: number
  color: string
}

/** Legend values sum to 845, matching the displayed Total Orders. */
export const ORDER_STATUS_SEGMENTS: DonutSegment[] = [
  { label: "Pending", value: 120, color: "#f5b942" },
  { label: "Processing", value: 210, color: "#ff6b6b" },
  { label: "Ready for Delivery", value: 180, color: "#22a34e" },
  { label: "Delivered", value: 335, color: "#2cc7b5" },
]

export type DonutArc = DonutSegment & {
  dashArray: string
  dashOffset: number
}

export function buildDonutSegments(
  segments: readonly DonutSegment[],
  radius = 52,
): DonutArc[] {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  const circumference = 2 * Math.PI * radius
  let consumed = 0

  return segments.map((segment) => {
    const length = total > 0 ? (segment.value / total) * circumference : 0
    const arc: DonutArc = {
      ...segment,
      dashArray: `${length.toFixed(2)} ${(circumference - length).toFixed(2)}`,
      dashOffset: consumed === 0 ? 0 : -consumed,
    }
    consumed += length
    return arc
  })
}
