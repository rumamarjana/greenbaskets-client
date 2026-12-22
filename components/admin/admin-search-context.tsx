"use client"

import { createContext, useContext, useMemo, useState, type ReactNode } from "react"

type AdminSearchContextValue = {
  query: string
  setQuery: (query: string) => void
}

const AdminSearchContext = createContext<AdminSearchContextValue | null>(null)

export function AdminSearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("")
  const value = useMemo(() => ({ query, setQuery }), [query])

  return (
    <AdminSearchContext.Provider value={value}>
      {children}
    </AdminSearchContext.Provider>
  )
}

export function useAdminSearch(): AdminSearchContextValue {
  const context = useContext(AdminSearchContext)
  if (!context) {
    throw new Error("useAdminSearch must be used inside AdminSearchProvider")
  }
  return context
}
