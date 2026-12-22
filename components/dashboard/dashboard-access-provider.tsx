"use client"

import { createContext, useCallback, useEffect, useState, type ReactNode } from "react"

import { authClient } from "@/lib/auth-client"
import {
  fetchDashboardAccess,
  type DashboardAccess,
} from "@/lib/dashboard-api"

export type SessionUser = {
  id: string
  name: string
  email: string
  photoUrl?: string | null
}

export type DashboardAccessState = {
  user: SessionUser | null
  access: DashboardAccess | null
  isPending: boolean
  error: string | null
  refresh: () => void
}

type ResolvedAccess = {
  key: string
  access: DashboardAccess | null
  error: string | null
}

export const DashboardAccessContext = createContext<DashboardAccessState | null>(
  null,
)

export function DashboardAccessProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const [resolved, setResolved] = useState<ResolvedAccess | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  const sessionUser = session?.user
  const userId = sessionUser?.id ?? null
  const key = userId ? `${userId}:${refreshToken}` : ""
  const isCurrent = resolved?.key === key

  useEffect(() => {
    if (sessionPending || !userId || !key) {
      return
    }

    let cancelled = false
    fetchDashboardAccess()
      .then((access) => {
        if (!cancelled) {
          setResolved({ key, access, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setResolved({
            key,
            access: null,
            error:
              cause instanceof Error
                ? cause.message
                : "Could not verify your dashboard access.",
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [sessionPending, userId, key])

  const refresh = useCallback(() => {
    setRefreshToken((token) => token + 1)
  }, [])

  const user: SessionUser | null = userId
    ? {
        id: userId,
        name: sessionUser?.name ?? "",
        email: sessionUser?.email ?? "",
        photoUrl: sessionUser?.photoUrl ?? null,
      }
    : null

  return (
    <DashboardAccessContext.Provider
      value={{
        user,
        access: isCurrent ? resolved?.access ?? null : null,
        isPending: sessionPending || (key !== "" && !isCurrent),
        error: isCurrent ? resolved?.error ?? null : null,
        refresh,
      }}
    >
      {children}
    </DashboardAccessContext.Provider>
  )
}
