// Buyer credit wallet: balance + history for the signed-in buyer,
// plus admin reversal when an order is refunded/cancelled.
// All credit writes happen server-side in checkout.functions after
// Paystack verification; buyers can never mint or cash out credit.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CREDIT_EXPIRY_DAYS, round2 } from "@/lib/cashback";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function admin(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function creditBalance(sb: any, userId: string): Promise<number> {
  const { data } = await sb.from("buyer_credit_lots")
    .select("amount_remaining")
    .eq("user_id", userId)
    .gt("amount_remaining", 0)
    .gt("expires_at", new Date().toISOString());
  return round2((data ?? []).reduce((s: number, r: any) => s + Number(r.amount_remaining), 0));
}

/** Deduct credit FIFO (soonest expiry first). Caller validated the amount. */
export async function spendCredit(sb: any, userId: string, orderId: string, amount: number) {
  if (amount <= 0) return;
  const { data: lots } = await sb.from("buyer_credit_lots")
    .select("id, amount_remaining")
    .eq("user_id", userId).gt("amount_remaining", 0)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: true });
  let left = amount;
  for (const lot of lots ?? []) {
    if (left <= 0) break;
    const take = Math.min(Number(lot.amount_remaining), left);
    await sb.from("buyer_credit_lots")
      .update({ amount_remaining: round2(Number(lot.amount_remaining) - take) })
      .eq("id", lot.id);
    left = round2(left - take);
  }
  if (left > 0) throw new Error("Credit balance changed — please retry checkout");
  await sb.from("buyer_credit_transactions").insert({
    user_id: userId, order_id: orderId, type: "spend", amount: -amount,
  });
}

/** Earn credit for a paid order. Unique(order_id) makes retries safe. */
export async function earnCredit(sb: any, userId: string, orderId: string, amount: number) {
  if (amount <= 0) return;
  const expires = new Date(Date.now() + CREDIT_EXPIRY_DAYS * 86400_000).toISOString();
  const { error } = await sb.from("buyer_credit_lots").insert({
    user_id: userId, order_id: orderId,
    amount_original: amount, amount_remaining: amount, expires_at: expires,
  });
  if (error) return; // already credited (duplicate verify) — do not double
  await sb.from("buyer_credit_transactions").insert({
    user_id: userId, order_id: orderId, type: "earn", amount,
  });
}

export const myCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = await admin();
    const [balance, { data: tx }, { data: lots }] = await Promise.all([
      creditBalance(sb, context.userId),
      sb.from("buyer_credit_transactions").select("id, type, amount, order_id, created_at")
        .eq("user_id", context.userId).order("created_at", { ascending: false }).limit(30),
      sb.from("buyer_credit_lots").select("amount_remaining, expires_at")
        .eq("user_id", context.userId).gt("amount_remaining", 0)
        .gt("expires_at", new Date().toISOString()).order("expires_at"),
    ]);
    return {
      balance,
      transactions: (tx ?? []) as { id: string; type: string; amount: number; order_id: string | null; created_at: string }[],
      nextExpiry: lots?.[0]
        ? { amount: Number(lots[0].amount_remaining), expiresAt: lots[0].expires_at as string }
        : null,
    };
  });

/** Admin: reverse credit earned on a refunded/cancelled order. */
export const adminReverseOrderCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = await admin();
    const { data: isAdmin } = await sb.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Admin only");
    const { data: lot } = await sb.from("buyer_credit_lots")
      .select("id, user_id, amount_remaining").eq("order_id", data.orderId).maybeSingle();
    if (!lot || Number(lot.amount_remaining) <= 0) return { reversed: 0 };
    const amount = Number(lot.amount_remaining);
    await sb.from("buyer_credit_lots").update({ amount_remaining: 0 }).eq("id", lot.id);
    await sb.from("buyer_credit_transactions").insert({
      user_id: lot.user_id, order_id: data.orderId, type: "reverse", amount: -amount,
    });
    return { reversed: amount };
  });
