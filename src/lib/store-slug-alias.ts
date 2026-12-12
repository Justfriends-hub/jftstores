// Clean public slugs for stores whose saved database slug is messy
// (e.g. a pasted WhatsApp link). The clean slug is what buyers and
// Google see; the old messy slug redirects to it. When the database
// row itself is renamed, remove the entry here.
export const CLEAN_SLUG_BY_SAVED: Record<string, string> = {
  "https-wa-me-message-5bvgwcl7z4qea1": "jokers-little-secret",
};

export const SAVED_SLUG_BY_CLEAN: Record<string, string> = Object.fromEntries(
  Object.entries(CLEAN_SLUG_BY_SAVED).map(([saved, clean]) => [clean, saved]),
);

export function cleanStoreSlug(slug: string): string {
  return CLEAN_SLUG_BY_SAVED[slug] ?? slug;
}
