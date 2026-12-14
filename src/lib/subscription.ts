// JFT shop subscription (Mark, 14 Dec 2026): 1 month free trial, then
// ₦5,000/month or ₦50,000/year. Unpaid after trial/period = shop FROZEN:
// owner still sees it in dashboard, public cannot see store/products.
export const SUBSCRIPTION_PLANS = {
  monthly: { id: "monthly", label: "Monthly", price: 5000, months: 1, blurb: "₦5,000 / month" },
  yearly: { id: "yearly", label: "Yearly", price: 50000, months: 12, blurb: "₦50,000 / year — 2 months free" },
} as const;
export type SubscriptionPlanId = keyof typeof SUBSCRIPTION_PLANS;

export type SubscriptionFields = {
  trial_ends_at?: string | null;
  subscription_plan?: string | null;
  subscription_period_end?: string | null;
  subscription_status?: string | null;
};

/** Latest date the shop is paid/trial-covered until (null = no cover). */
export function shopLiveUntil(s: SubscriptionFields | null | undefined): Date | null {
  if (!s) return null;
  const dates = [s.trial_ends_at, s.subscription_period_end]
    .filter(Boolean).map((d) => new Date(d as string).getTime())
    .filter((t) => Number.isFinite(t));
  return dates.length ? new Date(Math.max(...dates)) : null;
}

/**
 * Live = inside trial or a paid period. Computed from dates, never from
 * the status column alone. Shops with no dates yet (pre-SQL rows) are
 * treated as live so nothing freezes before the migration backfills.
 */
export function isShopLive(s: SubscriptionFields | null | undefined, now = new Date()): boolean {
  const until = shopLiveUntil(s);
  if (!until) return true;
  return until.getTime() > now.getTime();
}

export function isShopFrozen(s: SubscriptionFields | null | undefined, now = new Date()): boolean {
  return !isShopLive(s, now);
}

/**
 * Publicly visible to buyers = admin-approved AND inside trial/paid period.
 * Pending/null/suspended/legacy-"active" sellers must not list anywhere
 * buyers can see (homepage deals, JFT AI, stores, sitemap) — their store
 * and product pages 404, so listing them creates dead-end clicks.
 * Every buyer-facing product/store query must gate on this (or the SQL
 * equivalent: status = 'approved' + liveShopOrFilter()).
 */
export function isShopPublic(
  s: (SubscriptionFields & { status?: string | null }) | null | undefined,
  now = new Date(),
): boolean {
  return !!s && s.status === "approved" && isShopLive(s, now);
}

export function daysLeft(s: SubscriptionFields | null | undefined, now = new Date()): number {
  const until = shopLiveUntil(s);
  if (!until) return 0;
  return Math.max(0, Math.ceil((until.getTime() - now.getTime()) / 86_400_000));
}

export function isOnTrial(s: SubscriptionFields | null | undefined, now = new Date()): boolean {
  if (!s?.trial_ends_at) return false;
  const trial = new Date(s.trial_ends_at).getTime();
  const paid = s.subscription_period_end ? new Date(s.subscription_period_end).getTime() : 0;
  return trial > now.getTime() && paid <= trial;
}

/** PostgREST .or() fragment: only shops inside trial or paid period. */
export function liveShopOrFilter(now = new Date()): string {
  const iso = now.toISOString();
  return `trial_ends_at.gt.${iso},subscription_period_end.gt.${iso}`;
}

export const SUBSCRIPTION_SELECT =
  "trial_ends_at, subscription_plan, subscription_period_end, subscription_status";
