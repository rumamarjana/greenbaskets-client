import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Leaf, Sparkles } from "lucide-react"

import styles from "../sign-up/signup.module.css"
import SigninForm from "./signin-form"

export default function SignInPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link aria-label="GreenBasket home" className={styles.brand} href="/">
          <span className={styles.brandMark}>
            <Leaf aria-hidden="true" size={20} />
          </span>
          <span>green<span className={styles.brandLight}>basket</span></span>
        </Link>
        <Link className={styles.backLink} href="/">
          <ArrowLeft aria-hidden="true" size={15} />
          Back to the market
        </Link>
      </header>

      <div className={styles.content}>
        <section aria-label="Welcome back to GreenBasket" className={styles.visualPanel}>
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
            Good things are growing in your neighborhood
          </div>
          <div className={styles.visualCopy}>
            <span>WELCOME BACK TO THE MARKET</span>
            <h2>Fresh finds are<br />waiting for you.</h2>
            <p>Sign in to pick up right where you left off with your local growers.</p>
          </div>
          <div className={styles.imageDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>

        <section aria-labelledby="signin-title" className={styles.formPanel}>
          <span className={styles.formEyebrow}>GOOD TO SEE YOU</span>
          <h1 className={styles.title} id="signin-title">Sign in</h1>
          <p className={styles.description}>
            Enter your email and password to access your GreenBasket account.
          </p>
          <SigninForm />
          <p className={styles.formFooter}>
            New to GreenBasket? <Link href="/auth/sign-up">Create an account</Link>
          </p>
        </section>
      </div>

      <footer className={styles.pageFooter}>
        <span>© GreenBasket</span>
        <span>Fresh from the neighborhood.</span>
      </footer>
    </main>
  )
}
