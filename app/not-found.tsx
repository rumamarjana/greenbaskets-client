import { ArrowLeft, Home, SearchX } from "lucide-react"
import Link from "next/link"

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
      <div className="w-full rounded-2xl border border-[#e6eee7] bg-white p-8 text-center shadow-[0_6px_24px_rgba(20,83,45,0.04)] sm:p-12">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#e6f7eb] text-[#15803d]">
          <SearchX aria-hidden="true" size={28} />
        </div>
        <p className="mt-6 text-[11px] font-bold tracking-widest text-[#15803d] uppercase">
          404 &middot; Page not found
        </p>
        <h1 className="mt-2 text-[24px] font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          We couldn&apos;t find that page
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[12px] leading-relaxed text-[#7a8b80] sm:text-[13px]">
          The link may be broken, or the page may have moved. Browse our fresh
          products or head back to the homepage.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            className="inline-flex items-center gap-2 rounded-xl bg-[#14532d] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-[#1d683b]"
            href="/"
          >
            <Home aria-hidden="true" size={14} />
            Back to home
          </Link>
          <Link
            className="inline-flex items-center gap-2 rounded-xl border border-[#d8ebdc] bg-white px-5 py-2.5 text-[12px] font-semibold text-[#14532d] transition-colors hover:bg-[#eef8ef]"
            href="/shop"
          >
            <ArrowLeft aria-hidden="true" size={14} />
            Browse products
          </Link>
        </div>
      </div>
    </main>
  )
}
