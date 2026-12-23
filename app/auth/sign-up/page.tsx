import Image from "next/image"
import Link from "next/link"
import { Sparkles } from "lucide-react"

import SignupForm from "./signup-form"
import styles from "./signup.module.css"

export default function SignUpPage() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <section aria-label="Welcome to GreenBasket" className={styles.visualPanel}>
          <Image
            alt="Fresh vegetables ready for a neighborhood market"
            className={styles.visualImage}
            fill
            sizes="(max-width: 760px) 100vw, 52vw"
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=85"
            unoptimized
          />
          <div className={styles.imageOverlay} />
          <div className={styles.imageBadge}>
            <Sparkles aria-hidden="true" size={15} />
            Good food, good neighbors
          </div>
          <div className={styles.visualCopy}>
            <span>FRESHER FOOD, CLOSER TO HOME</span>
            <h2>Make room for<br />a little more fresh.</h2>
            <p>Meet the local growers and shops behind your next favorite basket.</p>
          </div>
          <div className={styles.imageDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>

        <section aria-labelledby="signup-title" className={styles.formPanel}>
          <span className={styles.formEyebrow}>YOUR FRESH START</span>
          <h1 className={styles.title} id="signup-title">Create your account</h1>
          <p className={styles.description}>
            Join GreenBasket for fresh finds from your neighborhood.
          </p>
          <SignupForm />
          <p className={styles.formFooter}>
            Ready to look around? <Link href="/">Explore the market</Link>
          </p>
        </section>
      </div>
    </main>
  )
}
