// Recently viewed products (this device only).
const KEY = "jfts.recent.v1";
const MAX = 12;

export function trackProductView(id: string) {
  try {
    const ids = recentProductIds().filter((x) => x !== id);
    ids.unshift(id);
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX)));
  } catch { /* noop */ }
}

export function recentProductIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
