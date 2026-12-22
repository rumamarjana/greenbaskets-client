import type { AdminStat } from "./admin-data"

/** Display fixtures only — no API supplies these customer metrics yet. */
export const CUSTOMER_STATS: AdminStat[] = [
  { id: "total-orders", label: "Total Orders", value: "5", icon: "orders", tone: "green" },
  { id: "pending-orders", label: "Pending Orders", value: "1", icon: "clock", tone: "orange" },
  { id: "completed-orders", label: "Completed Orders", value: "3", icon: "check", tone: "blue" },
  { id: "cancelled-orders", label: "Cancelled Orders", value: "1", icon: "x", tone: "red" },
]

export type PaymentStatus = "Paid" | "Pending" | "Failed"
export type OrderStatus = "Processing" | "Delivered" | "Pending" | "Cancelled"

export type CustomerOrder = {
  id: string
  date: string
  amount: number
  paymentStatus: PaymentStatus
  orderStatus: OrderStatus
}

/** Display fixtures only — not authoritative order or payment data. */
export const RECENT_CUSTOMER_ORDERS: CustomerOrder[] = [
  {
    id: "#ORD-7845",
    date: "Dec 19, 2026 · 10:24 AM",
    amount: 32.5,
    paymentStatus: "Paid",
    orderStatus: "Processing",
  },
  {
    id: "#ORD-7844",
    date: "Dec 18, 2026 · 06:40 PM",
    amount: 18.2,
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "#ORD-7843",
    date: "Dec 17, 2026 · 04:15 PM",
    amount: 27.99,
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "#ORD-7842",
    date: "Dec 14, 2026 · 11:05 AM",
    amount: 45.0,
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "#ORD-7841",
    date: "Dec 12, 2026 · 09:30 AM",
    amount: 22.4,
    paymentStatus: "Pending",
    orderStatus: "Pending",
  },
  {
    id: "#ORD-7840",
    date: "Dec 09, 2026 · 02:50 PM",
    amount: 14.75,
    paymentStatus: "Paid",
    orderStatus: "Cancelled",
  },
]

export function filterCustomerOrders(
  orders: readonly CustomerOrder[],
  query: string,
): CustomerOrder[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return [...orders]
  }
  return orders.filter((order) =>
    [
      order.id,
      order.date,
      order.amount.toFixed(2),
      order.paymentStatus,
      order.orderStatus,
    ].some((field) => field.toLowerCase().includes(normalized)),
  )
}
