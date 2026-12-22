"use client"

import { useContext } from "react"

import {
  DashboardAccessContext,
  type DashboardAccessState,
} from "@/components/dashboard/dashboard-access-provider"

export function useDashboardAccess(): DashboardAccessState {
  const context = useContext(DashboardAccessContext)
  if (!context) {
    throw new Error(
      "useDashboardAccess must be used inside DashboardAccessProvider",
    )
  }
  return context
}
