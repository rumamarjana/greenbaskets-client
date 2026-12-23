"use client"

import Link from "next/link"
import {
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  UserRound,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { useDashboardAccess } from "@/hooks/use-dashboard-access"
import { useSignOut } from "@/hooks/use-sign-out"
import { authClient } from "@/lib/auth-client"
import { getNavItemsForRole, isCustomerRole } from "@/lib/dashboard-roles"

import { CartIndicator } from "../cart/cart-indicator"
import { UserAvatar } from "./user-avatar"

export function HeaderAuthActions() {
  const { data: session, isPending } = authClient.useSession()
  const { access, isPending: accessPending } = useDashboardAccess()
  const { signOut, isSigningOut } = useSignOut()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!profileMenuOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [profileMenuOpen])

  if (isPending || (session?.user && (accessPending || !access))) {
    return <span aria-hidden="true" className="auth-loading-indicator" />
  }

  const user = session?.user

  if (!user || !access) {
    return (
      <>
        <Link className="sign-in-link" href="/auth/sign-in">
          Login
        </Link>
        <Link className="header-cta" href="/auth/sign-up">
          <span className="header-cta-full">Register</span>
          <span className="header-cta-short">Register</span>
          <ArrowUpRight aria-hidden="true" size={16} />
        </Link>
      </>
    )
  }

  const profileHref =
    getNavItemsForRole(access.role).find((item) => item.icon === "profile")?.href ??
    `${access.dashboardPath}/profile`

  return (
    <>
      {access.role === "CUSTOMER" && isCustomerRole(user.role) && (
        <CartIndicator />
      )}
      <Link
        aria-label="Dashboard"
        className="dashboard-nav-link"
        href={access.dashboardPath}
      >
        <LayoutDashboard aria-hidden="true" size={15} />
        <span>Dashboard</span>
      </Link>
      <div className="relative" ref={profileMenuRef}>
        <button
          aria-expanded={profileMenuOpen}
          aria-haspopup="menu"
          aria-label="Profile menu"
          className="signed-in-user cursor-pointer border-0 bg-transparent p-0"
          onClick={() => setProfileMenuOpen((open) => !open)}
          title={user.email}
          type="button"
        >
          <UserAvatar name={user.name} photoUrl={user.photoUrl} />
          <span className="signed-in-name">{user.name}</span>
          <ChevronDown aria-hidden="true" size={13} />
        </button>
        {profileMenuOpen && (
          <div
            className="absolute top-[calc(100%+10px)] right-0 z-50 min-w-[180px] rounded-xl border border-[#e7eee7] bg-white p-2 text-[12px] shadow-lg"
            role="menu"
          >
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#33473b] hover:bg-[#f2f7f2]"
              href={profileHref}
              onClick={() => setProfileMenuOpen(false)}
              role="menuitem"
            >
              <UserRound aria-hidden="true" size={14} />
              Profile
            </Link>
            <button
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[#b42318] hover:bg-[#fef2f2] disabled:opacity-60"
              disabled={isSigningOut}
              onClick={() => {
                setProfileMenuOpen(false)
                void signOut()
              }}
              role="menuitem"
              type="button"
            >
              <LogOut aria-hidden="true" size={14} />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
