import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Carrot,
  ClipboardCheck,
  Leaf,
  Milk,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Tag,
  Truck,
  Wheat,
} from "lucide-react"
import { AiGroceryAssistant } from "@/components/customer/ai-grocery-assistant"
import { FeaturedProducts } from "@/components/customer/featured-products"
import { NewsletterSignup } from "@/components/customer/newsletter-signup"
import { HeroSection } from "./hero-section"

const categories = [
  { name: "Fresh produce", detail: "Picked at its best", icon: Carrot },
  { name: "Dairy & eggs", detail: "Goodness from nearby", icon: Milk },
  { name: "Bakery", detail: "Baked fresh daily", icon: Wheat },
  { name: "Pantry staples", detail: "Your everyday favorites", icon: PackageCheck },
]

const benefits = [
  {
    title: "Fresh & Quality Products",
    description: "Carefully selected groceries from trusted local stores.",
    icon: Leaf,
  },
  {
    title: "Affordable Prices",
    description: "Everyday value and honest prices for your weekly shop.",
    icon: Tag,
  },
  {
    title: "Fast Home Delivery",
    description: "Fresh picks delivered to your doorstep, right on time.",
    icon: Truck,
  },
  {
    title: "Secure Payment System",
    description: "A safer, smoother checkout from start to finish.",
    icon: ShieldCheck,
  },
]

const shoppingSteps = [
  {
    title: "Browse Grocery Products",
    description: "Explore fresh finds from neighborhood stores.",
    icon: Search,
  },
  {
    title: "Add Products to Cart",
    description: "Choose your favorites and set the quantities.",
    icon: ShoppingBasket,
  },
  {
    title: "Place Your Order",
    description: "Review your basket and place your order securely.",
    icon: ClipboardCheck,
  },
  {
    title: "Receive Home Delivery",
    description: "Relax while your groceries come to your door.",
    icon: Truck,
  },
]

export default function Page() {
  return (
    <main className="greenbasket-home" id="top">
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

      <FeaturedProducts />

      <section
        aria-labelledby="why-greenbasket-title"
        className="bg-white px-5 py-12 sm:px-8 sm:py-16"
        id="why-greenbasket"
      >
        <div className="mx-auto w-full max-w-300">
          <div className="mb-7 max-w-2xl">
            <span className="section-kicker">GOOD FOOD, GOOD NEIGHBORS</span>
            <h2
              className="mt-2 text-[25px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[32px]"
              id="why-greenbasket-title"
            >
              Why Choose GreenBasket?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#617267]">
              A simpler way to bring trusted local groceries home.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ title, description, icon: Icon }, index) => (
              <article
                className="group rounded-2xl border border-[#e6eee7] bg-[#fbfdfb] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#b8d9be] hover:bg-white hover:shadow-[0_12px_28px_rgba(20,83,45,0.08)]"
                key={title}
              >
                <span
                  className={`grid size-12 place-items-center rounded-2xl ${
                    index % 2 === 0
                      ? "bg-[#e9f6eb] text-[#15803d]"
                      : "bg-[#f0f6e5] text-[#547c32]"
                  }`}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={1.9} />
                </span>
                <h3 className="mt-4 text-[14px] font-bold text-[#1b3023]">
                  {title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#718177]">
                  {description}
                </p>
                <BadgeCheck
                  aria-hidden="true"
                  className="mt-4 text-[#72ad7e] transition-transform duration-200 group-hover:scale-110"
                  size={17}
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-title"
        className="mx-auto w-full max-w-300 px-5 py-12 sm:px-8 sm:py-16"
        id="how-it-works"
      >
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <span className="section-kicker">FRESHNESS, MADE EASY</span>
          <h2
            className="mt-2 text-[25px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[32px]"
            id="how-title"
          >
            How It Works
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#617267]">
            From a quick browse to groceries at your door in four easy steps.
          </p>
        </div>

        <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          <div
            aria-hidden="true"
            className="absolute top-13 right-[12%] left-[12%] hidden border-t-2 border-dashed border-[#c9e6ce] lg:block"
          />
          {shoppingSteps.map(({ title, description, icon: Icon }, index) => (
            <article
              className="relative z-10 rounded-2xl border border-[#e6eee7] bg-white p-5 text-center shadow-[0_5px_20px_rgba(20,83,45,0.035)] transition-all duration-200 hover:-translate-y-1 hover:border-[#b8d9be] hover:shadow-[0_12px_28px_rgba(20,83,45,0.08)]"
              key={title}
            >
              <span className="relative mx-auto grid size-16 place-items-center rounded-full border-4 border-white bg-[#e9f6eb] text-[#14532d] shadow-[0_0_0_1px_#d8ebdc]">
                <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
                <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-[#14532d] text-[10px] font-bold text-white">
                  {index + 1}
                </span>
              </span>
              <h3 className="mt-4 text-[14px] font-bold text-[#1b3023]">
                {title}
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#718177]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <AiGroceryAssistant />
      <NewsletterSignup />
    </main>
  )
}
