"use client"

import { ShieldCheck, Store, Users } from "lucide-react"
import { useState } from "react"

import {
  assignUserRole,
  filterUsers,
  INITIAL_ADMIN_USERS,
  ROLE_OPTIONS,
  type AdminUser,
  type UserRole,
} from "@/lib/admin-data"
import { cn } from "@/lib/utils"

import { useAdminSearch } from "./admin-search-context"

const ROLE_BADGE: Record<UserRole, string> = {
  ADMIN: "bg-[#e8ddff] text-[#6d28d9]",
  STORE_MANAGER: "bg-[#d8efde] text-[#15803d]",
  CUSTOMER: "bg-[#d8e9ff] text-[#2563eb]",
}

export function RoleManagement() {
  const { query } = useAdminSearch()
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_ADMIN_USERS)
  const [feedback, setFeedback] = useState<string | null>(null)

  const visibleUsers = filterUsers(users, query)
  const roleCount = (role: UserRole) =>
    users.filter((user) => user.role === role).length

  function handleRoleChange(userId: string, role: UserRole) {
    const target = users.find((user) => user.id === userId)
    setUsers((current) => assignUserRole(current, userId, role))
    if (target) {
      const label =
        ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role
      setFeedback(`${target.name} is now marked as ${label}.`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            Store Managers
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Mark users as Store Manager, Customer, or Admin.
          </p>
        </div>
        <span className="rounded-full border border-[#d7e8da] bg-[#eef8f0] px-3 py-1.5 text-[11px] font-semibold text-[#15803d]">
          Preview · local changes only
        </span>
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

      <section className="rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-bold text-[#1b3023]">
            User Role Assignments
          </h2>
          {feedback && (
            <p aria-live="polite" className="text-[11px] font-semibold text-[#15803d]">
              {feedback}
            </p>
          )}
        </div>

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
                  <td className="py-3 pr-3">{user.joined}</td>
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
                      className="h-8 rounded-lg border border-[#dfe8df] bg-[#fafcf9] px-2.5 text-[11px] font-semibold text-[#1b3023] focus:border-[#14532d] focus:outline-none"
                      onChange={(event) =>
                        handleRoleChange(user.id, event.target.value as UserRole)
                      }
                      value={user.role}
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {visibleUsers.length === 0 && (
                <tr>
                  <td
                    className="py-8 text-center text-[12px] text-[#87978c]"
                    colSpan={5}
                  >
                    No users match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[10px] text-[#87978c]">
          Role selections update this preview only. Server-side authentication,
          authorization, and persistence will be added when the admin API is
          implemented.
        </p>
      </section>
    </div>
  )
}
