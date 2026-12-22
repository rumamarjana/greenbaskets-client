"use client"

import Link from "next/link"
import { ArrowUpRight, LayoutDashboard, LogOut } from "lucide-react"

import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { useSignOut } from "@/hooks/use-sign-out"
import { authClient } from "@/lib/auth-client"

import { UserAvatar } from "./user-avatar"

export function HeaderAuthActions() {
  const { data: session, isPending } = authClient.useSession()
  const { access, isPending: accessPending } = useDashboardAccess()
  const { signOut, isSigningOut } = useSignOut()

  if (isPending || (session?.user && (accessPending || !access))) {
    return <span aria-hidden="true" className="auth-loading-indicator" />
  }

  const user = session?.user

  if (!user || !access) {
    return (
      <>
        <Link className="sign-in-link" href="/auth/sign-in">
          Sign in
        </Link>
        <Link className="header-cta" href="/auth/sign-up">
          <span className="header-cta-full">Create account</span>
          <span className="header-cta-short">Sign up</span>
          <ArrowUpRight aria-hidden="true" size={16} />
        </Link>
      </>
    )
  }

  return (
    <>
      <Link
        aria-label="Dashboard"
        className="dashboard-nav-link"
        href={access.dashboardPath}
      >
        <LayoutDashboard aria-hidden="true" size={15} />
        <span>Dashboard</span>
      </Link>
      <span className="signed-in-user" title={user.email}>
        <UserAvatar name={user.name} photoUrl={user.photoUrl} />
        <span className="signed-in-name">{user.name}</span>
      </span>
      <button
        aria-label="Sign out"
        className="sign-out-button"
        disabled={isSigningOut}
        onClick={() => void signOut()}
        type="button"
      >
        <LogOut aria-hidden="true" size={15} />
        <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
      </button>
    </>
  )
}
