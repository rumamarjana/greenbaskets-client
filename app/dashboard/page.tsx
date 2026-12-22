"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Leaf, LogOut } from "lucide-react"
import { useEffect, useState } from "react"

import { UserAvatar } from "@/components/auth/user-avatar"
import { authClient } from "@/lib/auth-client"

import styles from "./dashboard.module.css"

export default function DashboardPage() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/auth/sign-in")
    }
  }, [isPending, session?.user, router])

  async function handleSignOut() {
    setIsSigningOut(true)
    try {
      await authClient.signOut()
      router.refresh()
      router.replace("/auth/sign-in")
    } finally {
      setIsSigningOut(false)
    }
  }

  if (isPending || !session?.user) {
    return (
      <main className={styles.page}>
        <p className={styles.loading} role="status">Loading your dashboard...</p>
      </main>
    )
  }

  const user = session.user

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link aria-label="GreenBasket home" className={styles.brand} href="/">
          <span className={styles.brandMark}>
            <Leaf aria-hidden="true" size={20} />
          </span>
          <span>green<span className={styles.brandLight}>basket</span></span>
        </Link>
        <div className={styles.headerActions}>
          <Link className={styles.backLink} href="/">
            <ArrowLeft aria-hidden="true" size={15} />
            Back to the market
          </Link>
          <button
            className={styles.signOutButton}
            disabled={isSigningOut}
            onClick={handleSignOut}
            type="button"
          >
            <LogOut aria-hidden="true" size={15} />
            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <section aria-labelledby="dashboard-title" className={styles.card}>
        <span className={styles.eyebrow}>YOUR ACCOUNT</span>
        <h1 id="dashboard-title">Welcome back, {user.name}</h1>
        <p className={styles.subtitle}>
          You are signed in to your GreenBasket dashboard.
        </p>

        <div className={styles.profile}>
          <UserAvatar name={user.name} photoUrl={user.photoUrl} size={76} />
          <dl className={styles.details}>
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role}</dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  )
}
