import Link from "next/link"
import { ArrowUpRight, Leaf, Sparkles } from "lucide-react"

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
          <Link aria-label="GreenBasket home" className="brand" href="#top">
            <span className="brand-mark">
              <Leaf aria-hidden="true" size={21} strokeWidth={2.2} />
            </span>
            <span>green<span className="brand-light">basket</span></span>
          </Link>

          <nav aria-label="Main navigation" className="main-nav">
            <Link href="#categories">Shop</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#why-greenbasket">Our promise</Link>
          </nav>

          <div className="header-actions">
            <Link className="sign-in-link" href="/auth/sign-in">Sign in</Link>
            <Link className="header-cta" href="/auth/sign-up">
              <span className="header-cta-full">Create account</span>
              <span className="header-cta-short">Sign up</span>
              <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </header>
      </div>
    </>
  )
}
