import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  MapPin,
  ShoppingBasket,
  Star,
} from "lucide-react"

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="hero-section">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-dot" />
          FRESHER FOOD, CLOSER TO HOME
        </div>
        <h1 id="hero-title">
          A little more
          <br />
          <span>fresh</span> in your day.
        </h1>
        <p className="hero-description">
          Fill your basket with farm-fresh favorites from the local shops and
          growers you love. We’ll bring the good stuff right to your door.
        </p>

        <div className="hero-actions">
          <Link className="primary-cta" href="#categories">
            Explore the market
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
          <Link className="text-cta" href="#how-it-works">
            How it works
            <span className="play-icon" aria-hidden="true">▶</span>
          </Link>
        </div>

        <div className="hero-proof">
          <div aria-label="Rated 4.9 out of 5" className="rating-proof">
            <span className="rating-stars" aria-hidden="true">
              <Star /><Star /><Star /><Star /><Star />
            </span>
            <span><strong>4.9/5</strong> from happy neighbors</span>
          </div>
          <span aria-hidden="true" className="proof-divider" />
          <div className="delivery-proof">
            <Clock3 aria-hidden="true" size={17} />
            <span>Same-day delivery</span>
          </div>
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-visual-glow" />
        <div className="hero-image-frame">
          <Image
            alt="A colorful selection of fresh vegetables at a local market"
            className="hero-image"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 48vw"
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=85"
            unoptimized
          />
          <div className="image-shade" />
          <div className="image-caption">
            <span className="caption-icon"><MapPin aria-hidden="true" size={16} /></span>
            <span>
              <strong>Rooted in your neighborhood</strong>
              <small>Good food, from good people</small>
            </span>
          </div>
        </div>

        <div className="floating-fresh-card">
          <span className="fresh-card-icon"><BadgeCheck aria-hidden="true" size={19} /></span>
          <span>
            <strong>Picked fresh</strong>
            <small>Chosen just for you</small>
          </span>
        </div>

        <div className="floating-basket-card">
          <span className="basket-card-icon"><ShoppingBasket aria-hidden="true" size={20} /></span>
          <span>
            <strong>Local goodness</strong>
            <small>All in one basket</small>
          </span>
          <span className="basket-card-arrow"><ArrowUpRight aria-hidden="true" size={15} /></span>
        </div>

        <span aria-hidden="true" className="hero-sparkle sparkle-one">✳</span>
        <span aria-hidden="true" className="hero-sparkle sparkle-two">✳</span>
      </div>
    </section>
  )
}
