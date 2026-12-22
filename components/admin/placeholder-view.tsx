import Link from "next/link"
import { ArrowLeft, Construction, type LucideIcon } from "lucide-react"

type PlaceholderViewProps = {
  title: string
  description: string
  icon?: LucideIcon
  dashboardHref?: string
}

export function PlaceholderView({
  title,
  description,
  icon: Icon = Construction,
  dashboardHref = "/dashboard/admin",
}: PlaceholderViewProps) {
  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
          {title}
        </h1>
        <p className="mt-1 text-[12px] text-[#7a8b80]">Platform Overview</p>
      </div>

      <section className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[#e7eee7] bg-white p-8 text-center shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
        <span className="grid size-14 place-items-center rounded-2xl bg-[#eef8f0] text-[#15803d]">
          <Icon aria-hidden="true" size={26} />
        </span>
        <h2 className="mt-4 text-[16px] font-bold text-[#1b3023]">
          Coming soon
        </h2>
        <p className="mt-2 max-w-sm text-[12px] leading-relaxed text-[#7a8b80]">
          {description}
        </p>
        <Link
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#14532d] px-4 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#1d683b]"
          href={dashboardHref}
        >
          <ArrowLeft aria-hidden="true" size={13} />
          Back to Dashboard
        </Link>
      </section>
    </div>
  )
}
