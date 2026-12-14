export const BRAND = {
  name: "JFT STORES — MARKETPLACE",
  short: "JFT STORES",
  tagline: "Negotiate the price. Pay protected. Many stores, one cart — shop small, live warm.",
  domain: "jftstores.lovable.app",
} as const;

export const STORE_CATEGORIES = [
  "Phones & Accessories",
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
export const CATEGORY_EQUIVALENTS: Record<string, string[]> = {
  Electronics: ["Tech", "Phones & Accessories"],
  Tech: ["Electronics", "Phones & Accessories"],
  "Phones & Accessories": ["Electronics", "Tech"],
  "Fashion & Apparel": ["Fashion"],
  Fashion: ["Fashion & Apparel"],
  "Beauty & Skincare": ["Beauty"],
  Beauty: ["Beauty & Skincare"],
};

// Seller category batches (Mark, 14 Dec 2026): sellers who choose more
// than one category are grouped — Gadgets batch and Clothes batch; every
// other category keeps its own place under "More categories".
export const CATEGORY_BATCHES: { name: string; blurb: string; categories: string[] }[] = [
  {
    name: "Gadgets batch",
    blurb: "Phones, accessories and electronics",
    categories: ["Phones & Accessories", "Electronics", "Tech"],
  },
  {
    name: "Clothes batch",
    blurb: "Wears and fashion",
    categories: ["Fashion & Apparel", "Jewelry", "Kids & Baby"],
  },
  {
    name: "More categories",
    blurb: "Everything else you sell",
    categories: ["Beauty & Skincare", "Home & Decor", "Food & Drink", "Art & Crafts", "Wellness", "Other"],
  },
];

export function batchForCategory(category: string): string {
  return CATEGORY_BATCHES.find((b) => b.categories.includes(category))?.name ?? "More categories";
}

// PostgREST .or(...) terms matching a store category in BOTH the new
// categories[] array and the legacy single category column, so buyer
// category pages keep working for old and new shops alike.
export function categoryOrFilter(category: string): string {
  return categoryMatchTerms(category)
    .flatMap((t) => [`categories.cs.{"${t}"}`, `category.ilike.%${t}%`])
    .join(",");
}

// Category change rule: twice a month; the signup choice counts as the
// first of the signup month, so one more edit that first month.
export const CATEGORY_EDITS_PER_MONTH = 2;
export function categoryEditsLeft(editsThisMonth: number): number {
  return Math.max(0, CATEGORY_EDITS_PER_MONTH - editsThisMonth);
}
export function nextCategoryEditDate(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
}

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
