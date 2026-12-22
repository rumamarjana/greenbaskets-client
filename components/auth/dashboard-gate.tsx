"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LoaderCircle, ShieldAlert } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"

import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { DashboardApiError, fetchDashboardAccess } from "@/lib/dashboard-api"
import type { UserRole } from "@/lib/dashboard-roles"

type DashboardGateProps = {
  allowedRoles: readonly UserRole[]
  children: ReactNode
}

type CheckResult = {
  key: string
  status: "allowed" | "forbidden" | "error"
}

function GateState({
  title,
  description,
  busy = false,
  href,
  linkLabel,
  onRetry,
}: {
  title: string
  description: string
  busy?: boolean
  href?: string
  linkLabel?: string
  onRetry?: () => void
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[#f5f8f5] px-6 text-center text-[#1b3023]">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#eef8f0] text-[#14532d]">
        {busy ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={22} />
        ) : (
          <ShieldAlert aria-hidden="true" size={22} />
        )}
      </span>
      <div>
        <h1 className="text-[18px] font-bold">{title}</h1>
        <p className="mt-1 max-w-sm text-[12px] text-[#7a8b80]">{description}</p>
      </div>
      {onRetry && (
        <button
          className="rounded-full bg-[#14532d] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#1d683b]"
          onClick={onRetry}
          type="button"
        >
          Try again
        </button>
      )}
      {href && linkLabel && (
        <Link
          className="rounded-full bg-[#14532d] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#1d683b]"
          href={href}
        >
          {linkLabel}
        </Link>
      )}
    </main>
  )
}

export function DashboardGate({ allowedRoles, children }: DashboardGateProps) {
  const { user, access, isPending, error } = useDashboardAccess()
  const pathname = usePathname()
  const router = useRouter()
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  const roleAllowed = access ? allowedRoles.includes(access.role) : false
  const forbidden = Boolean(access) && !roleAllowed
  const checkKey = `${access?.role ?? ""}:${pathname}:${retryToken}`

  useEffect(() => {
    if (isPending) {
      return
    }
    if (!user || !access) {
      router.replace("/auth/sign-in")
      return
    }
    if (!roleAllowed) {
      router.replace(access.dashboardPath)
    }
  }, [isPending, user, access, roleAllowed, router])

  useEffect(() => {
    if (isPending || !user || !access || !roleAllowed) {
      return
    }

    let cancelled = false
    fetchDashboardAccess(pathname)
      .then(() => {
        if (!cancelled) {
          setCheckResult({ key: checkKey, status: "allowed" })
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) {
          return
        }
        if (cause instanceof DashboardApiError && cause.status === 403) {
          setCheckResult({ key: checkKey, status: "forbidden" })
          router.replace(access.dashboardPath)
          return
        }
        setCheckResult({ key: checkKey, status: "error" })
      })

    return () => {
      cancelled = true
    }
  }, [isPending, user, access, roleAllowed, pathname, checkKey, router])

  const pathStatus = checkResult?.key === checkKey ? checkResult.status : "checking"

  if (isPending) {
    return (
      <GateState
        busy
        description="Checking your session and permissions..."
        title="Loading dashboard"
      />
    )
  }

  if (!user || !access) {
    return (
      <GateState
        description={error ?? "You need to sign in before accessing this dashboard."}
        href="/auth/sign-in"
        linkLabel="Go to sign in"
        title="Sign in required"
      />
    )
  }

  if (forbidden || pathStatus === "forbidden") {
    return (
      <GateState
        busy
        description={`Redirecting you to ${access.dashboardPath}...`}
        href={access.dashboardPath}
        linkLabel="Go to my dashboard"
        title="Access restricted"
      />
    )
  }

  if (pathStatus === "error") {
    return (
      <GateState
        description="We could not verify your dashboard access right now."
        href="/"
        linkLabel="Back to home"
        onRetry={() => setRetryToken((token) => token + 1)}
        title="Verification failed"
      />
    )
  }

  if (pathStatus !== "allowed") {
    return (
      <GateState
        busy
        description="Verifying access to this page..."
        title="Loading dashboard"
      />
    )
  }

  return <>{children}</>
}
