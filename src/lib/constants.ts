export const BRAND = {
  name: "JFT STORES — MARKETPLACE",
  short: "JFT STORES",
  tagline: "Highly Recommended — Join our active community and shop from verified independent stores. Many stores, one cart.",
  domain: "jftstores.lovable.app",
} as const;

export const STORE_CATEGORIES = [
  "Fashion & Apparel",
  "Beauty & Skincare",
  "Home & Decor",
  "Food & Drink",
  "Art & Crafts",
  "Jewelry",
  "Kids & Baby",
  "Electronics",
  "Tech",
  "Wellness",
  "Other",
] as const;

export type StoreCategory = typeof STORE_CATEGORIES[number];

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);

// Some sellers were filed under a near-synonym of a listed category
// (for example "Tech" for electronics). Category filters should treat
// those spellings as the same category.
export const CATEGORY_EQUIVALENTS: Record<string, string[]> = { Electronics: ["Tech"], Tech: ["Electronics"] };

// Category values that match a filter, including equivalents.
// Strips characters that would break a PostgREST .or(...) filter.
export function categoryMatchTerms(category: string): string[] {
    const clean = category.replace(/[%_,]/g, "").trim();
  return [clean, ...(CATEGORY_EQUIVALENTS[clean] ?? [])];
}

export const PH_AREAS = [
  "GRA", "Rumuola", "Trans Amadi", "Woji", "Choba", "Eleme", "Oyigbo",
  "Ikwerre Road", "Ada George", "Rumuokoro", "PH Town", "Other Port Harcourt",
] as const;
