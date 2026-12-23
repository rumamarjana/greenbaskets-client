"use client"

import { Camera, CirclePlay, Mail, UsersRound } from "lucide-react"
import { useState, type FormEvent } from "react"

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/", icon: Camera },
  { label: "Facebook", href: "https://www.facebook.com/", icon: UsersRound },
  { label: "YouTube", href: "https://www.youtube.com/", icon: CirclePlay },
]

export function NewsletterSignup() {
  const [email, setEmail] = useState("")
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setEmail("")
  }

  return (
    <section
      aria-labelledby="newsletter-title"
      className="px-5 py-12 sm:px-8 sm:py-16"
      id="stay-connected"
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 rounded-3xl border border-[#dcebdd] bg-gradient-to-br from-[#eef8ef] via-white to-[#f4f9e9] p-6 shadow-[0_12px_36px_rgba(20,83,45,0.06)] sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.85fr)] lg:items-center lg:gap-12 lg:p-12">
        <div>
          <span className="section-kicker">STAY CONNECTED</span>
          <h2
            className="mt-2 max-w-xl text-[25px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[32px]"
            id="newsletter-title"
          >
            A little more fresh in your inbox.
          </h2>
          <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-[#617267]">
            Get seasonal picks, local favorites, and good things growing near you.
          </p>

          <div className="mt-6">
            <p className="mb-2 text-[11px] font-semibold text-[#4c6053]">
              Follow along
            </p>
            <nav aria-label="Social media" className="flex items-center gap-2.5">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-full border border-[#dcebdd] bg-white text-[#14532d] transition-all hover:-translate-y-0.5 hover:border-[#9bcba5] hover:bg-[#f4fbf4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
                  href={href}
                  key={label}
                  rel="noreferrer"
                  target="_blank"
                >
                  <Icon aria-hidden="true" size={17} />
                </a>
              ))}
            </nav>
          </div>
        </div>

        <div className="rounded-2xl border border-white/80 bg-white/80 p-4 shadow-[0_8px_24px_rgba(20,83,45,0.05)] sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-[#14532d]">
            <span className="grid size-9 place-items-center rounded-xl bg-[#e8f5e9]">
              <Mail aria-hidden="true" size={17} />
            </span>
            <span className="text-[13px] font-bold text-[#1b3023]">
              Get the GreenBasket note
            </span>
          </div>
          <form
            className="flex flex-col gap-2.5 sm:flex-row"
            onSubmit={handleSubmit}
          >
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              autoComplete="email"
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#dfe8df] bg-white px-3.5 text-[12px] text-[#162b20] outline-none transition-colors placeholder:text-[#9aa99f] focus:border-[#65a878] focus:ring-3 focus:ring-[#14532d]/10"
              id="newsletter-email"
              onChange={(event) => {
                setEmail(event.target.value)
                setSubmitted(false)
              }}
              placeholder="Your email address"
              required
              type="email"
              value={email}
            />
            <button
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#14532d] px-5 text-[12px] font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#1d683b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
              type="submit"
            >
              Subscribe
            </button>
          </form>
          <p
            aria-live="polite"
            className="mt-3 min-h-4 text-[11px] text-[#617267]"
            role="status"
          >
            {submitted
              ? "Thanks for staying connected!"
              : "Fresh updates only. Unsubscribe whenever you like."}
          </p>
        </div>
      </div>
    </section>
  )
}
