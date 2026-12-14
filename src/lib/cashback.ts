// JFT markup + buyer cashback (Mark, 14 Dec 2026 — corrected model).
// Seller lists their base price (products.price, unchanged in DB).
// Buyer sees/pays base x 1.10. Seller receives their full base price;
// the 10% on top is JFT's. Buyer who pays through the website earns
// credit = 5% of the seller base price (base ₦10,000 -> buyer pays
// ₦11,000, seller receives ₦10,000, buyer earns ₦500 credit).
// Negotiation offers are made against the DISPLAYED (buyer) price;
// the seller's secret minimum is a base amount, so an offer auto-closes
// when offer / 1.10 >= min, and the seller receives offer / 1.10.
export const MARKUP_RATE = 0.1;
export const CASHBACK_RATE = 0.05;
export const CREDIT_EXPIRY_DAYS = 90;

export const round2 = (n: number) => Math.round(n * 100) / 100;
/** Buyer-facing price: base + 10%, rounded to the nearest whole ₦. */
export const displayPrice = (base: number) => Math.round(Math.max(0, base) * (1 + MARKUP_RATE));
/** Seller's share of a buyer/display amount (e.g. an accepted offer). */
export const baseFromDisplay = (display: number) => round2(Math.max(0, display) / (1 + MARKUP_RATE));
/** JFT's 10% on top of a base amount (exact difference after rounding). */
export const markupFor = (base: number) => round2(displayPrice(base) - base);
/** Buyer credit: 5% of seller base actually paid for (whole ₦). */
export const creditEarnedForBase = (basePaid: number) => Math.round(Math.max(0, basePaid) * CASHBACK_RATE);
