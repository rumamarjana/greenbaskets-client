export function slugifyCategoryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function filterCategoriesByName<
  T extends { name: string; slug: string; parentId: string | null; sortOrder: number },
>(categories: readonly T[], query: string): T[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return [...categories]
  }
  return categories.filter((category) =>
    [
      category.name,
      category.slug,
      category.parentId ?? "",
      String(category.sortOrder),
    ].some((field) => field.toLowerCase().includes(normalized)),
  )
}
