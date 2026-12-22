import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  Store,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import type { StatIcon, StatTone } from "@/lib/admin-data"

const ICONS: Record<StatIcon, LucideIcon> = {
  users: Users,
  store: Store,
  orders: ShoppingBag,
  box: Package,
  clock: Clock,
  check: CheckCircle2,
  dollar: DollarSign,
  alert: AlertTriangle,
  x: XCircle,
}

const TONES: Record<StatTone, { card: string; icon: string }> = {
  blue: { card: "bg-[#edf5ff]", icon: "bg-[#d8e9ff] text-[#2563eb]" },
  green: { card: "bg-[#eef8f0]", icon: "bg-[#d8efde] text-[#15803d]" },
  purple: { card: "bg-[#f5f0ff]", icon: "bg-[#e8ddff] text-[#7c3aed]" },
  orange: { card: "bg-[#fff5eb]", icon: "bg-[#ffe6cc] text-[#ea580c]" },
  teal: { card: "bg-[#eaf8f6]", icon: "bg-[#d2f0eb] text-[#0d9488]" },
  red: { card: "bg-[#fff0f0]", icon: "bg-[#ffdcdc] text-[#dc2626]" },
}

type StatCardProps = {
  label: string
  value: string
  icon: StatIcon
  tone: StatTone
  className?: string
}

export function StatCard({ label, value, icon, tone, className }: StatCardProps) {
  const Icon = ICONS[icon]
  const toneStyles = TONES[tone]

  return (
    <div
      className={cn(
        "flex min-h-[104px] items-center gap-3.5 rounded-2xl border border-[#e7eee7] px-4 py-3.5",
        toneStyles.card,
        className,
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          toneStyles.icon,
        )}
      >
        <Icon aria-hidden="true" size={18} strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] leading-[1.25] font-semibold text-[#55685c]">
          {label}
        </p>
        <p className="mt-1 text-[19px] leading-tight font-bold tracking-tight text-[#1b3023]">
          {value}
        </p>
      </div>
    </div>
  )
}
