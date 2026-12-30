"use client"

import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useState, type FormEvent } from "react"

import { UserAvatar } from "@/components/auth/user-avatar"
import { authClient } from "@/lib/auth-client"
import { DashboardApiError } from "@/lib/dashboard-api"
import {
  fetchOwnProfile,
  updateOwnProfile,
  validateProfileInput,
  type UpdateProfileInput,
  type UserProfile,
} from "@/lib/profile-api"

type LoadedData = {
  token: number
  profile: UserProfile | null
  error: string | null
}

function formatMemberSince(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "long",
        timeZone: "UTC",
        year: "numeric",
      })
}

function RoleDetailsCard({ profile }: { profile: UserProfile }) {
  const { roleDetails } = profile
  return (
    <section className="rounded-2xl border border-[#e7eee7] bg-[#f6faf6] p-5">
      <h2 className="text-[13px] font-bold text-[#1b3023]">
        {roleDetails.roleLabel} Information
      </h2>
      <dl className="mt-3 grid grid-cols-1 gap-3 text-[12px] sm:grid-cols-2">
        {roleDetails.scope && (
          <div>
            <dt className="font-semibold text-[#7a8b80]">Access Scope</dt>
            <dd className="mt-0.5 font-semibold text-[#1b3023]">
              {roleDetails.scope} administration
            </dd>
          </div>
        )}
        {profile.role === "STORE_MANAGER" && (
          <div>
            <dt className="font-semibold text-[#7a8b80]">Assigned Store</dt>
            <dd className="mt-0.5 font-semibold text-[#1b3023]">
              {roleDetails.store
                ? `${roleDetails.store.name} (${roleDetails.store.status})`
                : "No store assigned"}
            </dd>
          </div>
        )}
        {profile.role === "CUSTOMER" && (
          <>
            <div>
              <dt className="font-semibold text-[#7a8b80]">Orders Placed</dt>
              <dd className="mt-0.5 font-semibold text-[#1b3023]">
                {(roleDetails.totalOrders ?? 0).toLocaleString("en-US")}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#7a8b80]">Member Since</dt>
              <dd className="mt-0.5 font-semibold text-[#1b3023]">
                {formatMemberSince(profile.createdAt) || "—"}
              </dd>
            </div>
          </>
        )}
        <div>
          <dt className="font-semibold text-[#7a8b80]">Account Status</dt>
          <dd className="mt-0.5 font-semibold text-[#15803d]">
            {profile.isActive ? "Active" : "Inactive"}
          </dd>
        </div>
      </dl>
    </section>
  )
}

export function ProfileView() {
  const { refetch: refetchSession } = authClient.useSession()
  const [refreshToken, setRefreshToken] = useState(0)
  const [data, setData] = useState<LoadedData | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [photoUrl, setPhotoUrl] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isLoading = data?.token !== refreshToken
  const profile = isLoading ? null : data.profile
  const loadError = isLoading ? null : data.error

  useEffect(() => {
    let cancelled = false
    fetchOwnProfile()
      .then((loaded) => {
        if (!cancelled) {
          setData({ token: refreshToken, profile: loaded, error: null })
          setName(loaded.name)
          setEmail(loaded.email)
          setPhotoUrl(loaded.photoUrl ?? "")
          setSaveError(null)
          setSuccessMessage(null)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setData({
            token: refreshToken,
            profile: null,
            error:
              cause instanceof DashboardApiError
                ? cause.message
                : "We couldn't load your profile.",
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [refreshToken])

  const reload = useCallback(() => {
    setRefreshToken((token) => token + 1)
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)
    setSaveError(null)
    setSuccessMessage(null)

    const input: UpdateProfileInput = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      photoUrl: photoUrl.trim() ? photoUrl.trim() : null,
    }
    const clientError = validateProfileInput(input)
    if (clientError) {
      setValidationError(clientError)
      return
    }

    setIsSaving(true)
    try {
      const updated = await updateOwnProfile(input)
      setData((current) =>
        current ? { ...current, profile: updated } : current,
      )
      setName(updated.name)
      setEmail(updated.email)
      setPhotoUrl(updated.photoUrl ?? "")
      await refetchSession()
      setSuccessMessage("Your profile has been updated.")
    } catch (cause: unknown) {
      setSaveError(
        cause instanceof DashboardApiError
          ? cause.message
          : "We couldn't update your profile.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#162b20] sm:text-[30px]">
            My Profile
          </h1>
          <p className="mt-1 text-[12px] text-[#7a8b80]">
            Manage your account details and profile image.
          </p>
        </div>
        {!isLoading && !loadError && (
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ebe4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4c6053] transition-colors hover:border-[#14532d]/30 hover:text-[#14532d]"
            onClick={reload}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Refresh
          </button>
        )}
      </div>

      {isLoading && (
        <div
          aria-busy="true"
          className="flex items-center gap-2 rounded-2xl border border-[#e7eee7] bg-white px-5 py-10 text-[13px] font-medium text-[#7a8b80]"
          role="status"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          Loading your profile...
        </div>
      )}

      {!isLoading && loadError && (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-[#f6d5d5] bg-[#fff5f5] px-5 py-6 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-2.5 text-[#9f1d1d]">
            <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
            <div>
              <p className="text-[13px] font-bold">Unable to load profile</p>
              <p className="mt-0.5 text-[12px]">{loadError}</p>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#14532d] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#166534] sm:self-auto"
            onClick={reload}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Try Again
          </button>
        </div>
      )}

      {!isLoading && !loadError && profile && (
        <>
          <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]">
            <UserAvatar
              name={profile.name}
              photoUrl={profile.photoUrl}
              size={64}
            />
            <div>
              <p className="text-[17px] font-bold text-[#1b3023]">
                {profile.name}
              </p>
              <p className="text-[12px] text-[#7a8b80]">{profile.email}</p>
              <span className="mt-2 inline-flex rounded-md bg-[#eef8f0] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
                {profile.roleDetails.roleLabel}
              </span>
            </div>
          </section>

          <RoleDetailsCard profile={profile} />

          <form
            className="space-y-4 rounded-2xl border border-[#e7eee7] bg-white p-5 shadow-[0_6px_24px_rgba(20,83,45,0.03)]"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <h2 className="text-[15px] font-bold text-[#1b3023]">
              Edit Profile
            </h2>

            {validationError && (
              <p
                className="rounded-lg border border-[#f6d5d5] bg-[#fff5f5] px-3 py-2 text-[12px] font-medium text-[#9f1d1d]"
                role="alert"
              >
                {validationError}
              </p>
            )}
            {saveError && (
              <p
                className="rounded-lg border border-[#f6d5d5] bg-[#fff5f5] px-3 py-2 text-[12px] font-medium text-[#9f1d1d]"
                role="alert"
              >
                {saveError}
              </p>
            )}
            {successMessage && (
              <p
                className="rounded-lg border border-[#d8efde] bg-[#eef8f0] px-3 py-2 text-[12px] font-semibold text-[#15803d]"
                role="status"
              >
                {successMessage}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-[11px] font-semibold text-[#55685c]">
                Full Name
                <input
                  className="mt-1.5 w-full rounded-lg border border-[#e4ebe4] bg-white px-3 py-2 text-[12px] font-normal text-[#1b3023] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
                  maxLength={100}
                  name="name"
                  onChange={(event) => setName(event.target.value)}
                  required
                  type="text"
                  value={name}
                />
              </label>
              <label className="block text-[11px] font-semibold text-[#55685c]">
                Email Address
                <input
                  className="mt-1.5 w-full rounded-lg border border-[#e4ebe4] bg-white px-3 py-2 text-[12px] font-normal text-[#1b3023] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
                  maxLength={254}
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label className="block text-[11px] font-semibold text-[#55685c] sm:col-span-2">
                Profile Image URL
                <input
                  className="mt-1.5 w-full rounded-lg border border-[#e4ebe4] bg-white px-3 py-2 text-[12px] font-normal text-[#1b3023] outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]/30"
                  name="photoUrl"
                  onChange={(event) => setPhotoUrl(event.target.value)}
                  placeholder="https://example.com/avatar.png"
                  type="url"
                  value={photoUrl}
                />
                <span className="mt-1 block text-[10px] font-normal text-[#87978c]">
                  Leave blank to remove the current profile image.
                </span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#166534] disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving && (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                    size={14}
                  />
                )}
                {isSaving ? "Saving changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}
