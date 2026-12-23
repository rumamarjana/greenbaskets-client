import Link from "next/link"
import { ArrowUpRight, Leaf, Sparkles } from "lucide-react"

import { HeaderAuthActions } from "@/components/auth/header-auth-actions"

export function SiteHeader() {
  return (
    <>
      <div className="announcement">
        <Sparkles aria-hidden="true" size={14} />
        <span>Good things are growing in your neighborhood</span>
        <ArrowUpRight aria-hidden="true" size={14} />
      </div>

      <div className="navigation-section">
        <header className="site-header">
          <Link aria-label="GreenBasket home" className="brand" href="/">
            <span className="brand-mark">
              <Leaf aria-hidden="true" size={21} strokeWidth={2.2} />
            </span>
            <span>green<span className="brand-light">basket</span></span>
          </Link>

          <nav aria-label="Main navigation" className="main-nav">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
          </nav>

          <div className="header-actions">
            <HeaderAuthActions />
          </div>
        </header>
      </div>
    </>
  )
}
