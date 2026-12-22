import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

export function PromoCard() {
  return (
    <section className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl border border-[#d5ebd8] bg-[#e8f7e6] p-6">
      <Image
        alt="Bag of fresh groceries"
        className="pointer-events-none absolute -right-3 bottom-0 h-[190px] w-[190px] object-contain sm:right-0"
        height={220}
        src="/grocery-bag.svg"
        unoptimized
        width={220}
      />

      <div className="relative z-10 max-w-[220px]">
        <p className="text-[10px] font-bold tracking-[0.12em] text-[#15803d] uppercase">
          Fresh Market
        </p>
        <h2 className="mt-2 text-[22px] leading-[1.15] font-extrabold tracking-tight text-[#143b24]">
          Fresh Groceries at Your Doorstep!
        </h2>
        <p className="mt-2 text-[11px] font-medium text-[#3f6b4c]">
          Shop Smart. Live Better.
        </p>
      </div>

      <Link
        className="relative z-10 mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#14532d] px-4 py-2 text-[11px] font-bold text-white transition-colors hover:bg-[#1d683b]"
        href="/"
      >
        Browse Products
        <ArrowRight aria-hidden="true" size={13} />
      </Link>
    </section>
  )
}
