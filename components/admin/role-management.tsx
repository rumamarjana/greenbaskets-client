"use client"

import { LoaderCircle, ShieldCheck, Store, Users } from "lucide-react"
import { useEffect, useState } from "react"

import { useDashboardSearch } from "@/components/dashboard/dashboard-search-context"
import { TableRowsSkeleton } from "@/components/ui/loading-skeleton"
import {
  assignManagedUserRole,
  assignManagerStore,
  DashboardApiError,
  fetchAssignableStores,
  fetchManagedUsers,
  fetchStoreManagers,
  setStoreManagerActive,
  type ManagedUser,
  type StoreOption,
} from "@/lib/dashboard-api"
import { filterUsers, ROLE_OPTIONS, type UserRole } from "@/lib/admin-data"
import { cn } from "@/lib/utils"

const ROLE_BADGE: Record<UserRole, string> = {
  ADMIN: "bg-[#e8ddff] text-[#6d28d9]",
  STORE_MANAGER: "bg-[#d8efde] text-[#15803d]",
  CUSTOMER: "bg-[#d8e9ff] text-[#2563eb]",
}

type LoadedData = {
  token: number
  users: ManagedUser[]
  managers: ManagedUser[]
  stores: StoreOption[]
  error: string | null
  storeError: string | null
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof DashboardApiError ? cause.message : fallback
}

export function RoleManagement() {
  const { query } = useDashboardSearch()
  const [data, setData] = useState<LoadedData | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      fetchManagedUsers(),
      fetchStoreManagers(),
      fetchAssignableStores(),
    ]).then(([usersResult, managersResult, storesResult]) => {
      if (cancelled) {
        return
      }
      const users = usersResult.status === "fulfilled" ? usersResult.value : []
      const managers =
        managersResult.status === "fulfilled" ? managersResult.value : []
      const stores = storesResult.status === "fulfilled" ? storesResult.value : []
      const loadFailure =
        usersResult.status === "rejected"
          ? usersResult.reason
          : managersResult.status === "rejected"
            ? managersResult.reason
            : null
      setData({
        token: refreshToken,
        users,
        managers,
        stores,
        error: loadFailure ? errorMessage(loadFailure, "Could not load users.") : null,
        storeError:
          storesResult.status === "rejected"
            ? errorMessage(storesResult.reason, "Could not load stores.")
            : null,
      })
    })
    return () => {
      cancelled = true
    }
  }, [refreshToken])

  const isLoading = data?.token !== refreshToken
  const users = isLoading ? [] : data.users
  const managers = isLoading ? [] : data.managers
  const stores = isLoading ? [] : data.stores
  const loadError = isLoading ? null : data.error
  const storeLoadError = isLoading ? null : data.storeError
  const visibleUsers = filterUsers(users, query)
  const visibleManagers = filterUsers(managers, query)
  const roleCount = (role: UserRole) =>
    users.filter((user) => user.role === role).length

  function reload() {
    setError(null)
    setRefreshToken((token) => token + 1)
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    const target = users.find((user) => user.id === userId)
    if (!target || target.role === role) {
      return
    }

    setUpdatingId(userId)
    setError(null)
    setFeedback(null)
    try {
      const updated = await assignManagedUserRole(userId, role)
      const label =
        ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role
      setFeedback(`${updated.name} is now marked as ${label}.`)
      reload()
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Could not update the role."))
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleStatusChange(manager: ManagedUser) {
    const nextActive = !manager.isActive
    setUpdatingId(manager.id)
    setError(null)
    setFeedback(null)
    try {
      const updated = await setStoreManagerActive(manager.id, nextActive)
      setFeedback(
        `${updated.name} is now ${updated.isActive ? "active" : "inactive"}.`,
      )
      reload()
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Could not update the account status."))
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleStoreChange(manager: ManagedUser, storeId: string | null) {
    if ((manager.assignedStoreId ?? null) === storeId) {
      return
    }

    setUpdatingId(manager.id)
    setError(null)
    setFeedback(null)
    try {
      const updated = await assignManagerStore(manager.id, storeId)
      setFeedback(
        updated.assignedStoreName
          ? `${updated.name} is now assigned to ${updated.assignedStoreName}.`
          : `${updated.name} is now unassigned from a store.`,
      )
      reload()
    } catch (cause: unknown) {
      setError(errorMessage(cause, "Could not update the store assignment."))
    } finally {
      setUpdatingId(null)
    }
  }

  const displayedError = error ?? loadError

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          Store Managers
        </h1>
        <p className="mt-1 text-[12px] text-[#7a8b80]">
          View registered Store Managers, assign their store, activate or
          deactivate accounts, and assign roles.
        </p>
      </div>

      <section
        aria-label="Role counts"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
      >
        {[
          {
            label: "Store Managers",
            count: roleCount("STORE_MANAGER"),
            icon: Store,
            tone: "bg-[#d8efde] text-[#15803d]",
          },
          {
            label: "Customers",
            count: roleCount("CUSTOMER"),
            icon: Users,
            tone: "bg-[#d8e9ff] text-[#2563eb]",
          },
          {
            label: "Admins",
            count: roleCount("ADMIN"),
            icon: ShieldCheck,
            tone: "bg-[#e8ddff] text-[#6d28d9]",
          },
        ].map(({ label, count, icon: Icon, tone }) => (
          <div
            className="flex items-center gap-3.5 rounded-2xl border border-[#e7eee7] bg-white px-4 py-4"
            key={label}
          >
            <span
              className={cn("grid size-10 place-items-center rounded-xl", tone)}
            >
              <Icon aria-hidden="true" size={18} />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#55685c]">{label}</p>
              <p className="mt-0.5 text-[19px] font-bold text-[#1b3023]">
                {count}
              </p>
            </div>
          </div>
        ))}
      </section>

      {displayedError && (
        <div
          aria-live="assertive"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[11px] font-medium text-[#b42318]"
          role="alert"
        >
          <span>{displayedError}</span>
          <button
            className="font-bold underline"
            onClick={reload}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {storeLoadError && (
        <div
          aria-live="assertive"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[11px] font-medium text-[#b42318]"
          role="alert"
        >
          <span>{storeLoadError}</span>
          <button
            className="font-bold underline"
            onClick={reload}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <p
          aria-live="polite"
          className="rounded-xl border border-[#ccebd3] bg-[#eef8f0] px-4 py-2.5 text-[11px] font-semibold text-[#15803d]"
        >
          {feedback}
        </p>
      )}

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-[#1b3023]">
              Registered Store Managers
            </h2>
            <p className="mt-0.5 text-[10px] text-[#87978c]">
              Inactive managers cannot access the Store Manager dashboard.
            </p>
          </div>
        </div>

        {isLoading ? (
          <TableRowsSkeleton columns={6} rows={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                  <th className="pb-2.5 pr-3 font-semibold">User</th>
                  <th className="pb-2.5 pr-3 font-semibold">Email</th>
                  <th className="pb-2.5 pr-3 font-semibold">Joined</th>
                  <th className="pb-2.5 pr-3 font-semibold">Assigned Store</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 pl-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleManagers.map((manager) => (
                  <tr
                    className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                    key={manager.id}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d8efde] text-[11px] font-bold text-[#15803d]">
                          {manager.name.charAt(0)}
                        </span>
                        <span className="font-semibold text-[#1b3023]">
                          {manager.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3">{manager.email}</td>
                    <td className="py-3 pr-3">
                      {manager.createdAt ? manager.createdAt.slice(0, 10) : "—"}
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Assign store for ${manager.name}`}
                        className="h-8 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-2.5 text-[11px] font-semibold text-[#1b3023] focus:border-[#14532d] focus:outline-none disabled:opacity-60"
                        disabled={updatingId === manager.id || stores.length === 0}
                        onChange={(event) =>
                          void handleStoreChange(
                            manager,
                            event.target.value ? event.target.value : null,
                          )
                        }
                        value={manager.assignedStoreId ?? ""}
                      >
                        <option value="">Unassigned</option>
                        {stores.map((store) => (
                          <option key={store.id} value={store.id}>
                            {store.name}
                          </option>
                        ))}
                      </select>
                      {updatingId === manager.id && (
                        <LoaderCircle
                          aria-hidden="true"
                          className="animate-spin text-[#14532d]"
                          size={14}
                        />
                      )}
                    </td>
                    <td className="py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                          manager.isActive
                            ? "bg-[#e6f7eb] text-[#15803d]"
                            : "bg-[#feecec] text-[#dc2626]",
                        )}
                      >
                        {manager.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <button
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[10px] font-bold transition-colors disabled:opacity-60",
                          manager.isActive
                            ? "bg-[#fee2e2] text-[#dc2626] hover:bg-[#fecaca]"
                            : "bg-[#d8efde] text-[#15803d] hover:bg-[#c3e6cb]",
                        )}
                        disabled={updatingId === manager.id}
                        onClick={() => void handleStatusChange(manager)}
                        type="button"
                      >
                        {updatingId === manager.id && (
                          <LoaderCircle
                            aria-hidden="true"
                            className="mr-1 inline animate-spin"
                            size={11}
                          />
                        )}
                        {updatingId === manager.id
                          ? "Updating..."
                          : manager.isActive
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
                {visibleManagers.length === 0 && (
                  <tr>
                    <td
                      className="py-8 text-center text-[12px] text-[#87978c]"
                      colSpan={6}
                    >
                      {query
                        ? `No store managers match “${query}”.`
                        : "No store managers registered yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <h2 className="mb-4 text-[15px] font-bold text-[#1b3023]">
          User Role Assignments
        </h2>

        {isLoading ? (
          <TableRowsSkeleton columns={5} rows={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#edf1ed] text-[10px] font-semibold text-[#87978c]">
                  <th className="pb-2.5 pr-3 font-semibold">User</th>
                  <th className="pb-2.5 pr-3 font-semibold">Email</th>
                  <th className="pb-2.5 pr-3 font-semibold">Joined</th>
                  <th className="pb-2.5 font-semibold">Current Role</th>
                  <th className="pb-2.5 pl-4 font-semibold">Assign Role</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr
                    className="border-b border-[#f2f5f2] text-[11px] text-[#33473b] last:border-0"
                    key={user.id}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d8efde] text-[11px] font-bold text-[#15803d]">
                          {user.name.charAt(0)}
                        </span>
                        <span className="font-semibold text-[#1b3023]">
                          {user.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3">{user.email}</td>
                    <td className="py-3 pr-3">
                      {user.createdAt ? user.createdAt.slice(0, 10) : "—"}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                          ROLE_BADGE[user.role],
                        )}
                      >
                        {ROLE_OPTIONS.find((option) => option.value === user.role)
                          ?.label ?? user.role}
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <select
                        aria-label={`Assign role for ${user.name}`}
                        className="h-8 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-2.5 text-[11px] font-semibold text-[#1b3023] focus:border-[#14532d] focus:outline-none disabled:opacity-60"
                        disabled={updatingId === user.id}
                        onChange={(event) =>
                          void handleRoleChange(
                            user.id,
                            event.target.value as UserRole,
                          )
                        }
                        value={user.role}
                      >
                        {ROLE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {updatingId === user.id && (
                        <LoaderCircle
                          aria-hidden="true"
                          className="animate-spin text-[#14532d]"
                          size={14}
                        />
                      )}
                    </td>
                  </tr>
                ))}
                {visibleUsers.length === 0 && (
                  <tr>
                    <td
                      className="py-8 text-center text-[12px] text-[#87978c]"
                      colSpan={5}
                    >
                      {query ? `No users match “${query}”.` : "No users found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
