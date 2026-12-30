"use client"

import { AlertTriangle, Home, RefreshCw } from "lucide-react"
import Link from "next/link"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
      <div
        aria-live="assertive"
        className="w-full rounded-2xl border border-[#f6d5d5] bg-white p-8 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-12"
        role="alert"
      >
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#feecec] text-[#dc2626]">
          <AlertTriangle aria-hidden="true" size={28} />
        </div>
        <h1 className="mt-6 text-[24px] font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          Something went wrong
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[12px] leading-relaxed text-[#7a8b80] sm:text-[13px]">
          We couldn&apos;t load this page. Please try again in a moment.
        </p>
        {error.digest && (
          <p className="mt-3 text-[11px] font-medium text-[#7a8b80]">
            Reference ID: {error.digest}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-[#1d683b]"
            onClick={reset}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} />
            Try again
          </button>
          <Link
            className="inline-flex items-center gap-2 rounded-xl border border-[#d8ebdc] bg-white px-5 py-2.5 text-[12px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef]"
            href="/"
          >
            <Home aria-hidden="true" size={14} />
            Back to home
          </Link>
        </div>
      </div>
    </main>
  )
}
