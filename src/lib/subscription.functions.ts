// Shop subscription billing: Paystack one-off payment per period
// (no Paystack plan codes needed). Server verifies amount + reference,
// extends the period from max(now, current cover end) so early renewal
// never loses days. Idempotent on reference.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SUBSCRIPTION_PLANS, shopLiveUntil } from "@/lib/subscription";

export const verifySubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      reference: z.string().min(6).max(200),
      plan: z.enum(["monthly", "yearly"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error("Payment provider not configured");
    const plan = SUBSCRIPTION_PLANS[data.plan];

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: seller } = await supabaseAdmin
      .from("sellers")
      .select("id, business_name, trial_ends_at, subscription_period_end")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!seller) throw new Error("No shop found for this account");

    // Idempotent: same reference already applied.
    const { data: existing } = await supabaseAdmin
      .from("subscription_payments" as never)
      .select("period_end")
      .eq("reference", data.reference)
      .maybeSingle();
    if (existing) return { ok: true, duplicate: true, periodEnd: (existing as { period_end: string }).period_end };

    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(data.reference)}`,
      { headers: { Authorization: `Bearer ${secret}` } },
    );
    if (!res.ok) throw new Error(`Payment verification failed (${res.status})`);
    const body = (await res.json()) as {
      status: boolean;
      data?: { status: string; amount: number; currency: string; metadata?: Record<string, unknown> };
    };
    if (!body.status || !body.data || body.data.status !== "success")
      throw new Error("Payment was not successful");
    if (body.data.currency && body.data.currency.toUpperCase() !== "NGN")
      throw new Error("Unexpected currency");
    if (body.data.amount < plan.price * 100)
      throw new Error("Paid amount does not match the selected plan");
    const metaSeller = body.data.metadata?.seller_id;
    if (metaSeller && metaSeller !== seller.id)
      throw new Error("Payment was made for a different shop");

    const now = new Date();
    const cover = shopLiveUntil(seller);
    const start = cover && cover > now ? cover : now;
    const end = new Date(start);
    end.setMonth(end.getMonth() + plan.months);

    const { error: payErr } = await supabaseAdmin.from("subscription_payments" as never).insert({
      seller_id: seller.id, reference: data.reference, plan: plan.id,
      amount: plan.price, period_start: start.toISOString(), period_end: end.toISOString(),
    } as never);
    if (payErr) throw new Error(payErr.message);

    const { error: updErr } = await supabaseAdmin
      .from("sellers")
      .update({
        subscription_plan: plan.id,
        subscription_period_end: end.toISOString(),
        subscription_status: "active",
      } as never)
      .eq("id", seller.id);
    if (updErr) throw new Error(updErr.message);

    // Receipt for the owner (bell + email mirror). Best-effort.
    await supabaseAdmin
      .from("notifications")
      .insert({
        user_id: context.userId,
        title: "Subscription payment received ✅",
        body: `${seller.business_name} is covered until ${end.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}. Your shop stays live for buyers.`,
        url: "/dashboard",
        type: "subscription",
      })
      .then(undefined, () => {});

    return { ok: true, duplicate: false, periodEnd: end.toISOString() };
  });
