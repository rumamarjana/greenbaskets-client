export const CATEGORY_IMAGE_FALLBACK = "/categories/category-placeholder.svg"

export function resolveCategoryImageSrc(
  imageKey: string | null | undefined,
): string {
  const value = typeof imageKey === "string" ? imageKey.trim() : ""
  if (!value) {
    return CATEGORY_IMAGE_FALLBACK
  }
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) {
    return value
  }
  if (/^[A-Za-z0-9._/-]+$/.test(value) && !value.includes("..")) {
    return `/${value.replace(/^\/+/, "")}`
  }
  return CATEGORY_IMAGE_FALLBACK
}
