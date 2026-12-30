"use client"

import { useRouter } from "next/navigation"
import { ArrowRight, LoaderCircle } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { authClient } from "@/lib/auth-client"
import { fetchDashboardAccess } from "@/lib/dashboard-api"
import {
  getPostSignInDestination,
  readSignInPurchaseIntent,
} from "@/lib/purchase-intent"

import styles from "../sign-up/signup.module.css"

function getSignedInDestination(
  role: string,
  dashboardPath: string,
): string {
  if (typeof window === "undefined") {
    return dashboardPath
  }
  const intent = readSignInPurchaseIntent(
    new URLSearchParams(window.location.search),
  )
  return getPostSignInDestination(role, dashboardPath, intent)
}

export default function SigninForm() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [message, setMessage] = useState("")
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const redirectStarted = useRef(false)

  useEffect(() => {
    if (isPending || !session?.user || redirectStarted.current) {
      return
    }

    let cancelled = false
    redirectStarted.current = true
    setIsRedirecting(true)

    fetchDashboardAccess()
      .then((access) => {
        if (!cancelled) {
          router.replace(getSignedInDestination(access.role, access.dashboardPath))
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setMessage(
            cause instanceof Error
              ? cause.message
              : "We could not determine your dashboard.",
          )
          setIsError(true)
          setIsRedirecting(false)
          redirectStarted.current = false
        }
      })

    return () => {
      cancelled = true
    }
  }, [isPending, session?.user, router])

  function showError(errorMessage: string) {
    setIsError(true)
    setMessage(errorMessage)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    setIsError(false)

    const formData = new FormData(event.currentTarget)
    const email = formData.get("email")
    const password = formData.get("password")

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      showError("Please enter your email address and password.")
      return
    }

    if (!process.env.NEXT_PUBLIC_SERVER_URL) {
      showError(
        "Sign in is not configured. Set NEXT_PUBLIC_SERVER_URL in client/.env and restart the client.",
      )
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      })

      if (error) {
        showError(error.message || "Sign in could not be completed. Please try again.")
        return
      }

      setIsRedirecting(true)
      redirectStarted.current = true
      const access = await fetchDashboardAccess()
      router.push(getSignedInDestination(access.role, access.dashboardPath))
      router.refresh()
    } catch (cause: unknown) {
      setIsRedirecting(false)
      redirectStarted.current = false
      showError(
        cause instanceof Error
          ? cause.message
          : "We couldn't reach the sign-in service. Check the server URL and try again.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span>Email address</span>
        <input
          autoComplete="email"
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
      </label>

      <label className={styles.field}>
        <span>Password</span>
        <input
          autoComplete="current-password"
          name="password"
          placeholder="Your password"
          required
          type="password"
        />
      </label>

      <button
        className={styles.submitButton}
        disabled={isSubmitting || isRedirecting}
        type="submit"
      >
        {(isSubmitting || isRedirecting) && (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
        )}
        {isSubmitting
          ? "Signing in..."
          : isRedirecting
            ? "Opening your dashboard..."
            : "Sign in"}
        {!isSubmitting && !isRedirecting && <ArrowRight aria-hidden="true" size={17} />}
      </button>

      <p
        aria-live={isError ? "assertive" : "polite"}
        className={`${styles.statusMessage} ${isError ? styles.errorMessage : ""}`}
        role={isError ? "alert" : "status"}
      >
        {message}
      </p>
    </form>
  )
}
