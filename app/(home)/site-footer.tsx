import Link from "next/link"
import {
  ArrowRight,
  AtSign,
  BadgePercent,
  Carrot,
  Camera,
  Leaf,
  Play,
  ShoppingBasket,
  Sprout,
} from "lucide-react"

export function SiteFooter() {
  return (
    <footer className="home-footer">
      <section aria-labelledby="footer-promo-title" className="footer-promo">
        <div className="footer-offer-badge">
          <BadgePercent aria-hidden="true" size={22} />
          <span>Special<br />Offer</span>
        </div>

        <div className="footer-promo-copy">
          <span className="footer-promo-kicker">A little extra goodness</span>
          <h2 id="footer-promo-title">Save more on<br />everyday essentials</h2>
          <Link className="footer-shop-button" href="#categories">
            Shop fresh deals <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>

        <div aria-hidden="true" className="footer-produce-art">
          <span className="footer-produce-glow" />
          <Sprout className="footer-art-sprout" size={42} strokeWidth={1.8} />
          <Carrot className="footer-art-carrot" size={37} strokeWidth={1.8} />
          <Leaf className="footer-art-leaf" size={33} strokeWidth={1.8} />
          <ShoppingBasket className="footer-art-basket" size={77} strokeWidth={1.6} />
        </div>
      </section>

      <div className="footer-bottom-shell">
        <div className="footer-bottom">
          <Link aria-label="GreenBasket home" className="brand footer-brand" href="#top">
            <span className="brand-mark">
              <Leaf aria-hidden="true" size={19} strokeWidth={2.2} />
            </span>
            <span className="footer-brand-copy">
              <strong>GreenBasket</strong>
              <small>Fresh from the neighborhood</small>
            </span>
          </Link>

          <p className="footer-tagline">Better groceries, a little closer to home.</p>

          <div aria-hidden="true" className="footer-socials">
            <span><AtSign size={15} /></span>
            <span><Camera size={15} /></span>
            <span><Play size={14} /></span>
          </div>
        </div>
      </div>
    </footer>
  )
}
