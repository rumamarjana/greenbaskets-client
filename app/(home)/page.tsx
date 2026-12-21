import Link from "next/link"
import { ArrowRight, ArrowUpRight, Carrot, Milk, PackageCheck, ShoppingBasket, Wheat } from "lucide-react"
import { HeroSection } from "./hero-section"
import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"

const categories = [
  { name: "Fresh produce", detail: "Picked at its best", icon: Carrot },
  { name: "Dairy & eggs", detail: "Goodness from nearby", icon: Milk },
  { name: "Bakery", detail: "Baked fresh daily", icon: Wheat },
  { name: "Pantry staples", detail: "Your everyday favorites", icon: PackageCheck },
]

export default function Page() {
  return (
    <main className="greenbasket-home" id="top">
      <SiteHeader />
      <HeroSection />

      <section aria-labelledby="categories-title" className="category-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="section-kicker">A MARKET FULL OF GOOD</span>
            <h2 id="categories-title">Your fresh picks, all in one place.</h2>
          </div>
          <Link className="browse-link" href="#how-it-works">
            Meet your local market <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map(({ name, detail, icon: Icon }, index) => (
            <article className={`category-card category-card-${index + 1}`} key={name}>
              <span className="category-icon"><Icon aria-hidden="true" size={21} /></span>
              <span className="category-copy">
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              <ArrowUpRight aria-hidden="true" className="category-arrow" size={17} />
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-title" className="how-section" id="how-it-works">
        <div className="how-icon"><ShoppingBasket aria-hidden="true" size={22} /></div>
        <div>
          <span className="section-kicker">FRESHNESS, MADE EASY</span>
          <h2 id="how-title">Shop local. Eat well. Feel good.</h2>
        </div>
        <p id="why-greenbasket">
          One happy little basket brings your neighborhood’s best straight to
          your kitchen.
        </p>
        <Link aria-label="Browse fresh groceries" className="how-link" href="#categories">
          <ArrowRight aria-hidden="true" size={19} />
        </Link>
      </section>

      <SiteFooter />
    </main>
  )
}
