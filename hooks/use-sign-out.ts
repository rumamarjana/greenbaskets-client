"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { authClient } from "@/lib/auth-client"

export function useSignOut() {
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function signOut() {
    setIsSigningOut(true)
    try {
      await authClient.signOut()
      router.refresh()
      router.replace("/auth/sign-in")
    } finally {
      setIsSigningOut(false)
    }
  }

  return { signOut, isSigningOut }
}
