"use client"

import { useState, type FormEvent } from "react"
import { ArrowRight, ShieldCheck } from "lucide-react"

import { authClient } from "@/lib/auth-client"

import styles from "./signup.module.css"

export default function SignupForm() {
  const [message, setMessage] = useState("")
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [accountCreated, setAccountCreated] = useState(false)

  function showError(errorMessage: string) {
    setIsError(true)
    setMessage(errorMessage)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    setIsError(false)

    const formData = new FormData(event.currentTarget)
    const name = formData.get("name")
    const email = formData.get("email")
    const photoUrl = formData.get("photoUrl")
    const password = formData.get("password")
    const confirmPassword = formData.get("confirmPassword")

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string" ||
      (photoUrl !== null && typeof photoUrl !== "string")
    ) {
      showError("Please complete all required fields and try again.")
      return
    }

    if (password !== confirmPassword) {
      showError("Your passwords do not match. Please check and try again.")
      return
    }

    if (!process.env.NEXT_PUBLIC_SERVER_URL) {
      showError(
        "Signup is not configured. Set NEXT_PUBLIC_SERVER_URL in client/.env and restart the client.",
      )
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(typeof photoUrl === "string" && photoUrl.trim()
          ? { photoUrl: photoUrl.trim() }
          : {}),
      })

      if (error) {
        showError(
          error.message || "Signup could not be completed. Please try again.",
        )
        return
      }

      setAccountCreated(true)
      setMessage("Your account was created successfully with the Customer role.")
    } catch {
      showError(
        "We couldn't reach the signup service. Check the server URL and try again.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span>Full name</span>
        <input
          autoComplete="name"
          name="name"
          placeholder="Your name"
          required
        />
      </label>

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
        <span>
          Profile photo URL <span className={styles.optionalLabel}>(optional)</span>
        </span>
        <input
          autoComplete="url"
          name="photoUrl"
          placeholder="https://example.com/your-photo.jpg"
          type="url"
        />
      </label>

      <div className={styles.passwordRow}>
        <label className={styles.field}>
          <span>Password</span>
          <input
            autoComplete="new-password"
            minLength={8}
            name="password"
            placeholder="At least 8 characters"
            required
            type="password"
          />
        </label>
        <label className={styles.field}>
          <span>Confirm password</span>
          <input
            autoComplete="new-password"
            minLength={8}
            name="confirmPassword"
            placeholder="Repeat password"
            required
            type="password"
          />
        </label>
      </div>

      <div className={styles.roleNote}>
        <ShieldCheck aria-hidden="true" size={17} />
        <p>
          Every new account starts as a <strong>Customer</strong>. An admin can
          update account roles later.
        </p>
      </div>

      <button
        className={styles.submitButton}
        disabled={isSubmitting || accountCreated}
        type="submit"
      >
        {isSubmitting
          ? "Creating account..."
          : accountCreated
            ? "Account created"
            : "Create account"}
        {!accountCreated && <ArrowRight aria-hidden="true" size={17} />}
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
