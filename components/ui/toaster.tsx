"use client"

import { Toast } from "@base-ui/react/toast"
import { X } from "lucide-react"
import type { ReactNode } from "react"

import { toastManager } from "@/lib/toast"

function ToastList() {
  const { toasts } = Toast.useToastManager()

  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label="Notifications"
        className="fixed top-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-105 flex-col gap-3 outline-none sm:right-6"
      >
        {toasts.map((toast) => {
          const isError = toast.type === "error"
          return (
            <Toast.Root
              className={`rounded-xl border px-4 py-3 shadow-lg transition-[transform,opacity] duration-300 data-ending-style:translate-x-full data-ending-style:opacity-0 data-starting-style:translate-x-full data-starting-style:opacity-0 ${
                isError
                  ? "border-[#fecaca] bg-[#fef2f2] text-[#b42318]"
                  : "border-[#b9dfc2] bg-[#f0faf2] text-[#176b36]"
              }`}
              key={toast.id}
              toast={toast}
            >
              <Toast.Content className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Toast.Title className="text-[12px] font-bold" />
                  <Toast.Description className="mt-0.5 text-[12px] font-medium" />
                </div>
                <Toast.Close
                  aria-label="Dismiss notification"
                  className="grid size-6 shrink-0 place-items-center rounded opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <X aria-hidden="true" size={15} />
                </Toast.Close>
              </Toast.Content>
            </Toast.Root>
          )
        })}
      </Toast.Viewport>
    </Toast.Portal>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider limit={3} timeout={4500} toastManager={toastManager}>
      {children}
      <ToastList />
    </Toast.Provider>
  )
}
