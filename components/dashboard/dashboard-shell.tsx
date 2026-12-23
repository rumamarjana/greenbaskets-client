"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowLeftRight,
  Bell,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Store,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { UserAvatar } from "@/components/auth/user-avatar"
import {
  getRoleLabel,
  type DashboardNavItem,
  type UserRole,
} from "@/lib/dashboard-roles"
import { cn } from "@/lib/utils"

import {
  DashboardSearchProvider,
  useDashboardSearch,
} from "./dashboard-search-context"
import type { SessionUser } from "./dashboard-access-provider"

const NAV_ICONS: Record<DashboardNavItem["icon"], LucideIcon> = {
  dashboard: LayoutDashboard,
  store: Store,
  transactions: ArrowLeftRight,
  profile: UserRound,
  box: Package,
  plus: PlusCircle,
  orders: ClipboardList,
  cart: ShoppingCart,
}

function isActiveNavItem(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function SidebarContent({
  navItems,
  pathname,
  isSigningOut,
  onNavigate,
  onSignOut,
}: {
  navItems: readonly DashboardNavItem[]
  pathname: string
  isSigningOut: boolean
  onNavigate: () => void
  onSignOut: () => void
}) {
  return (
    <div className="flex h-full flex-col">
      <Link
        aria-label="GreenBasket home"
        className="flex flex-col items-center gap-2 px-4 pt-6 pb-7 text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9e96e]"
        href="/"
        onClick={onNavigate}
      >
        <ShoppingBasket
          aria-hidden="true"
          className="text-[#c9e96e]"
          size={30}
          strokeWidth={2}
        />
        <span className="text-[15px] leading-none font-bold tracking-tight">
          GreenBasket
        </span>
      </Link>

      <nav aria-label="Dashboard navigation" className="space-y-1 px-3.5">
        {navItems.map((item) => {
          const Icon = NAV_ICONS[item.icon]
          const active = isActiveNavItem(pathname, item.href)
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9e96e]",
                active
                  ? "bg-[#2b7a4b] text-white shadow-sm"
                  : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
              href={item.href}
              key={item.href}
              onClick={onNavigate}
            >
              <Icon aria-hidden="true" size={16} strokeWidth={2} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-white/12 px-3.5 py-4">
        <button
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9e96e]"
          disabled={isSigningOut}
          onClick={onSignOut}
          type="button"
        >
          <LogOut aria-hidden="true" size={16} strokeWidth={2} />
          <span>{isSigningOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  )
}

function DashboardShellContent({
  role,
  navItems,
  user,
  isSigningOut,
  onSignOut,
  children,
}: DashboardShellProps) {
  const pathname = usePathname()
  const { query, setQuery } = useDashboardSearch()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<"notifications" | "account" | null>(
    null,
  )
  const actionsRef = useRef<HTMLDivElement>(null)

  const displayName = user?.name?.trim() || getRoleLabel(role)
  const profileHref =
    navItems.find((item) => item.icon === "profile")?.href ?? "/"

  useEffect(() => {
    if (!openMenu) {
      return
    }
    function handlePointerDown(event: MouseEvent) {
      if (
        actionsRef.current &&
        !actionsRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [openMenu])

  return (
    <div className="flex min-h-full flex-1 bg-[#f5f8f5] text-[#1b3023]">
      {drawerOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-[#0f2b1c]/45 lg:hidden"
          onClick={() => setDrawerOpen(false)}
          type="button"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-[220px] bg-[#14532d] shadow-lg transition-transform lg:static lg:translate-x-0 lg:shadow-none",
          drawerOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <SidebarContent
          isSigningOut={isSigningOut}
          navItems={navItems}
          onNavigate={() => setDrawerOpen(false)}
          onSignOut={onSignOut}
          pathname={pathname}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[68px] shrink-0 items-center gap-3 border-b border-[#e8eee8] bg-white px-4 lg:px-7">
          <button
            aria-label="Open navigation"
            aria-expanded={drawerOpen}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-[#4c6053] transition-colors hover:bg-[#eef4ee] lg:hidden"
            onClick={() => setDrawerOpen(true)}
            type="button"
          >
            <Menu aria-hidden="true" size={19} />
          </button>

          <label className="relative flex min-w-0 max-w-[380px] flex-1 items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 text-[#9aa99f]"
              size={15}
            />
            <span className="sr-only">Search dashboard</span>
            <input
              className="h-9 w-full rounded-full border border-[#e8eee8] bg-[#f6f8f6] pr-9 pl-9 text-[12px] text-[#1b3023] placeholder:text-[#9aa99f] focus:border-[#7ab98d] focus:bg-white focus:outline-none"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search anything..."
              type="search"
              value={query}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="absolute right-2.5 grid size-5 place-items-center rounded-full text-[#87978c] hover:bg-[#e8eee8]"
                onClick={() => setQuery("")}
                type="button"
              >
                <X aria-hidden="true" size={12} />
              </button>
            )}
          </label>

          <div
            className="relative ml-auto flex items-center gap-2 sm:gap-4"
            ref={actionsRef}
          >
            <button
              aria-expanded={openMenu === "notifications"}
              aria-label="Notifications"
              className="relative grid size-9 place-items-center rounded-full text-[#4c6053] transition-colors hover:bg-[#eef4ee]"
              onClick={() =>
                setOpenMenu((current) =>
                  current === "notifications" ? null : "notifications",
                )
              }
              type="button"
            >
              <Bell aria-hidden="true" size={17} />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-[#e8a33d]" />
            </button>

            {openMenu === "notifications" && (
              <div className="absolute top-12 right-0 z-50 w-64 rounded-xl border border-[#e7eee7] bg-white p-4 text-[12px] shadow-lg">
                <p className="font-bold text-[#1b3023]">Notifications</p>
                <p className="mt-2 text-[#7c8e82]">You&apos;re all caught up.</p>
              </div>
            )}

            <button
              aria-expanded={openMenu === "account"}
              aria-label="Account menu"
              className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 transition-colors hover:bg-[#eef4ee]"
              onClick={() =>
                setOpenMenu((current) =>
                  current === "account" ? null : "account",
                )
              }
              type="button"
            >
              <span className="grid size-8 place-items-center overflow-hidden rounded-full bg-[#14532d] ring-2 ring-[#d8efde]">
                <UserAvatar
                  name={displayName}
                  photoUrl={user?.photoUrl}
                  size={32}
                />
              </span>
              <span className="hidden text-[12px] font-semibold text-[#1b3023] sm:inline">
                {getRoleLabel(role)}
              </span>
              <ChevronDown aria-hidden="true" className="text-[#6b7d72]" size={13} />
            </button>

            {openMenu === "account" && (
              <div className="absolute top-12 right-0 z-50 w-56 rounded-xl border border-[#e7eee7] bg-white p-2 text-[12px] shadow-lg">
                <div className="border-b border-[#eef2ee] px-3 py-2">
                  <p className="truncate font-bold text-[#1b3023]">
                    {displayName}
                  </p>
                  {user?.email && (
                    <p className="truncate text-[11px] text-[#7c8e82]">
                      {user.email}
                    </p>
                  )}
                </div>
                <Link
                  className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-[#33473b] hover:bg-[#f2f7f2]"
                  href={profileHref}
                  onClick={() => setOpenMenu(null)}
                >
                  <UserRound aria-hidden="true" size={14} />
                  Profile
                </Link>
                {role === "ADMIN" && (
                  <Link
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#33473b] hover:bg-[#f2f7f2]"
                    href="/dashboard/admin/store-managers"
                    onClick={() => setOpenMenu(null)}
                  >
                    <Store aria-hidden="true" size={14} />
                    Manage Roles
                  </Link>
                )}
                <button
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[#b42318] hover:bg-[#fef2f2] disabled:opacity-60"
                  disabled={isSigningOut}
                  onClick={onSignOut}
                  type="button"
                >
                  <LogOut aria-hidden="true" size={14} />
                  {isSigningOut ? "Signing out..." : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}

type DashboardShellProps = {
  role: UserRole
  navItems: readonly DashboardNavItem[]
  user: SessionUser | null
  isSigningOut: boolean
  onSignOut: () => void
  children: ReactNode
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <DashboardSearchProvider>
      <DashboardShellContent {...props} />
    </DashboardSearchProvider>
  )
}
