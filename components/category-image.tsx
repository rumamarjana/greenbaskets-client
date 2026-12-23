"use client"

import Image from "next/image"
import { useState } from "react"

import {
  CATEGORY_IMAGE_FALLBACK,
  resolveCategoryImageSrc,
} from "@/lib/category-image"

type CategoryImageProps = {
  alt: string
  className?: string
  fallbackSrc?: string
  imageKey: string | null | undefined
} & (
  | { fill: true; sizes?: string }
  | { fill?: false; height: number; width: number }
)

export function CategoryImage(props: CategoryImageProps) {
  const { alt, className, fallbackSrc = CATEGORY_IMAGE_FALLBACK, imageKey } = props
  const resolvedSrc = resolveCategoryImageSrc(imageKey)
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)
  const src = brokenSrc === resolvedSrc ? fallbackSrc : resolvedSrc

  return (
    <Image
      alt={alt}
      className={className}
      onError={() => setBrokenSrc(resolvedSrc)}
      src={src}
      unoptimized
      {...(props.fill
        ? { fill: true, sizes: props.sizes }
        : { width: props.width, height: props.height })}
    />
  )
}
