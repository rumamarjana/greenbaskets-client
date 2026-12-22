"use client"

import Image from "next/image"
import { useState } from "react"

const PLACEHOLDER_IMAGE = "/avatar-placeholder.svg"

type UserAvatarProps = {
  name: string
  photoUrl?: string | null
  size?: number
}

function getSafePhotoUrl(photoUrl?: string | null): string | null {
  if (typeof photoUrl !== "string" || !photoUrl.trim()) {
    return null
  }

  try {
    const parsed = new URL(photoUrl.trim())
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

export function UserAvatar({ name, photoUrl, size = 36 }: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const safePhotoUrl = getSafePhotoUrl(photoUrl)
  const src =
    safePhotoUrl && failedUrl !== safePhotoUrl ? safePhotoUrl : PLACEHOLDER_IMAGE

  return (
    <Image
      alt={`${name}'s profile picture`}
      className="user-avatar"
      height={size}
      onError={() => {
        if (safePhotoUrl) {
          setFailedUrl(safePhotoUrl)
        }
      }}
      src={src}
      style={{ width: size, height: size }}
      unoptimized
      width={size}
    />
  )
}
