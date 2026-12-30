"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react"

import { authClient } from "@/lib/auth-client"

import styles from "./signup.module.css"

const SIGNUP_ROLES = ["CUSTOMER", "STORE_MANAGER"] as const
type SignupRole = (typeof SIGNUP_ROLES)[number]

function isSignupRole(value: FormDataEntryValue | null): value is SignupRole {
  return typeof value === "string" && SIGNUP_ROLES.includes(value as SignupRole)
}

export default function SignupForm() {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
    const role = formData.get("role")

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

    if (!isSignupRole(role)) {
      showError("Please select a role: Customer or Store Manager.")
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
        role,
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

      router.push("/")
      router.refresh()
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
        <span>Role</span>
        <select defaultValue="" name="role" required>
          <option disabled value="">
            Select your role
          </option>
          <option value="CUSTOMER">Customer (normal user)</option>
          <option value="STORE_MANAGER">Store Manager</option>
        </select>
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
          Choose <strong>Customer</strong> or <strong>Store Manager</strong>.
          Admin accounts are created only through an authorized process.
        </p>
      </div>

      <button
        className={styles.submitButton}
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting && (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
        )}
        {isSubmitting ? "Creating account..." : "Create account"}
        {!isSubmitting && <ArrowRight aria-hidden="true" size={17} />}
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
