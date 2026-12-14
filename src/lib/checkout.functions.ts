// Server functions for Paystack-backed checkout.
import { createServerFn } from "@tanstack/react-start";
import { isShopPublic } from "@/lib/subscription";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { baseFromDisplay, creditEarnedForBase, displayPrice, round2 } from "@/lib/cashback";
import { creditBalance, earnCredit, spendCredit } from "@/lib/cashback.functions";

const cartItemSchema = z.object({
  productId: z.string().uuid(),
  sellerId: z.string().uuid(),
  productName: z.string().min(1).max(200),
  price: z.number().nonnegative(),
  quantity: z.number().int().positive().max(999),
  negotiationId: z.string().uuid().nullable().optional(),
});

const verifySchema = z.object({
  reference: z.string().min(6).max(200),
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.string().trim().email().max(200),
  customerPhone: z.string().trim().min(4).max(40),
  deliveryAddress: z.string().trim().min(3).max(300),
  deliveryArea: z.string().trim().min(2).max(60).optional(),
  logisticsCompanyId: z.string().uuid().nullable().optional(),
  deliveryLat: z.number().min(-90).max(90).nullable().optional(),
  deliveryLng: z.number().min(-180).max(180).nullable().optional(),
  items: z.array(cartItemSchema).min(1).max(200),
  useCredit: z.boolean().optional(),
});

/**
 * Server-side price resolution: for each item, if a valid (accepted + non-expired)
 * negotiation exists for this customer/product/seller, use negotiated_price. Never
 * trust the client-sent price beyond product lookup.
 */
async function resolveVerifiedItems(
  customerId: string,
  items: z.infer<typeof cartItemSchema>[],
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const productIds = Array.from(new Set(items.map((i) => i.productId)));
  const { data: products } = await supabaseAdmin
    .from("products")
    .select("id, price, name, seller_id, is_active")
    .in("id", productIds);
  const pmap = new Map((products ?? []).map((p) => [p.id, p]));
  const sellerIds = Array.from(new Set((products ?? []).map((p) => p.seller_id)));
  const { data: shopRows } = await supabaseAdmin
    .from("sellers")
    .select("id, business_name, status, trial_ends_at, subscription_period_end")
    .in("id", sellerIds);
  // Same gate as the public pages: only approved, non-frozen shops can
  // sell. A pending seller's product must not check out via a stale cart.
  for (const shop of shopRows ?? []) {
    if (!isShopPublic(shop as never))
      throw new Error(`${shop.business_name} is currently unavailable. Remove its items to continue.`);
  }
  for (const p of products ?? []) {
    if ((p as { is_active?: boolean }).is_active === false)
      throw new Error(`${p.name} is no longer available. Remove it to continue.`);
  }

  const { data: negs } = await supabaseAdmin
    .from("negotiated_prices")
    .select("id, product_id, seller_id, negotiated_price, original_price, status, expires_at")
    .eq("customer_id", customerId)
    .eq("status", "accepted")
    .in("product_id", productIds);
  const now = Date.now();
  const validNegs = new Map<string, { id: string; price: number }>();
  for (const n of negs ?? []) {
    if (new Date(n.expires_at).getTime() > now) {
      validNegs.set(`${n.product_id}:${n.seller_id}`, {
        id: n.id, price: Number(n.negotiated_price),
      });
    }
  }

  // Markup model: products.price is the seller BASE. Buyer pays
  // displayPrice(base) = base x 1.10 (whole ₦). Negotiated prices are
  // buyer/display amounts; seller receives offer / 1.10. Server-side
  // authoritative — client-sent prices are never trusted.
  let total = 0; // buyer/display items total
  let baseTotal = 0; // seller base total (credit earn basis)
  const rows = items.map((i) => {
    const p = pmap.get(i.productId);
    if (!p) throw new Error(`Product not found: ${i.productId}`);
    if (p.seller_id !== i.sellerId) throw new Error("Item/seller mismatch");
    const base = Number(p.price);
    const original = displayPrice(base);
    const key = `${i.productId}:${i.sellerId}`;
    const neg = validNegs.get(key);
    const effective = neg && neg.price < original ? neg.price : original;
    const sellerUnit = neg && neg.price < original ? baseFromDisplay(neg.price) : base;
    total += effective * i.quantity;
    baseTotal += sellerUnit * i.quantity;
    return {
      product_id: i.productId,
      seller_id: i.sellerId,
      product_name: p.name,
      quantity: i.quantity,
      price_at_purchase: effective,
      original_price: original,
      negotiated_price: neg && neg.price < original ? neg.price : null,
      price_reduction: neg && neg.price < original ? round2(original - neg.price) : null,
      negotiation_id: neg && neg.price < original ? neg.id : null,
      commission_amount: round2((effective - sellerUnit) * i.quantity),
      seller_net: round2(sellerUnit * i.quantity),
    };
  });
  return { total: round2(total), baseTotal: round2(baseTotal), rows };
}

/**
 * Public helper for client: get the server-verified total in NGN
 * for the cart before initializing Paystack.
 */
/** Server-verified delivery fee: approved company fee for area x store count. */
async function resolveDeliveryFee(companyId: string | null | undefined, area: string | undefined, sellerCount: number) {
  if (!companyId || !area) return { feePerStore: 0, deliveryTotal: 0, company: null as null | { id: string; user_id: string; name: string } };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: feeRow } = await supabaseAdmin.from("logistics_fees")
    .select("fee, logistics_companies(id, user_id, name, approved, active)")
    .eq("company_id", companyId).eq("area", area).maybeSingle();
  const company = feeRow?.logistics_companies as unknown as
    { id: string; user_id: string; name: string; approved: boolean; active: boolean } | null;
  if (!feeRow || !company?.approved || !company?.active)
    throw new Error("Selected logistics company does not cover this area");
  const feePerStore = Number(feeRow.fee);
  return { feePerStore, deliveryTotal: feePerStore * sellerCount, company };
}


export const computeVerifiedTotal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({
    items: z.array(cartItemSchema).min(1).max(200),
    deliveryArea: z.string().max(60).optional(),
    logisticsCompanyId: z.string().uuid().nullable().optional(),
    useCredit: z.boolean().optional(),
    }).parse(d))
  .handler(async ({ data, context }) => {
    const { total, baseTotal, rows } = await resolveVerifiedItems(context.userId, data.items);
    const sellerCount = new Set(data.items.map((i) => i.sellerId)).size;
    const { deliveryTotal } = await resolveDeliveryFee(data.logisticsCompanyId, data.deliveryArea, sellerCount);
    void rows;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const balance = await creditBalance(supabaseAdmin as never, context.userId);
    const creditApplied = data.useCredit ? Math.min(balance, total) : 0;
    return {
      total: round2(total - creditApplied + deliveryTotal),
      itemsTotal: total, deliveryTotal, discount: creditApplied,
      creditBalance: balance, creditApplied,
      creditEarned: creditEarnedForBase(total > 0 ? baseTotal * ((total - creditApplied) / total) : 0),
    };
  });

export const verifyPaystackAndCreateOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => verifySchema.parse(d))
  .handler(async ({ data, context }) => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error("Payment provider not configured");

    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(data.reference)}`,
      { headers: { Authorization: `Bearer ${secret}` } },
    );
    if (!res.ok) throw new Error(`Payment verification failed (${res.status})`);
    const body = (await res.json()) as {
      status: boolean;
      data?: { status: string; amount: number; currency: string; reference: string };
    };
    if (!body.status || !body.data || body.data.status !== "success") {
      throw new Error("Payment was not successful");
    }
    if (body.data.currency && body.data.currency.toUpperCase() !== "NGN") {
      throw new Error("Unexpected currency");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { total: expectedTotal, baseTotal, rows } = await resolveVerifiedItems(
      context.userId, data.items,
    );
    const sellerCount = new Set(rows.map((r) => r.seller_id)).size;
    const { feePerStore, deliveryTotal, company } = await resolveDeliveryFee(
      data.logisticsCompanyId, data.deliveryArea, sellerCount);
    // Duplicate verify (retry/refresh): never create or credit twice.
    const { data: existing } = await supabaseAdmin.from("orders")
      .select("id, credit_earned").eq("payment_reference", data.reference).maybeSingle();
    if (existing) return { ok: true, orderId: existing.id, duplicate: true, creditEarned: Number((existing as {credit_earned?:number}).credit_earned ?? 0) };

    const balance = await creditBalance(supabaseAdmin as never, context.userId);
    const creditApplied = data.useCredit ? Math.min(balance, expectedTotal) : 0;
    const creditEarned = creditEarnedForBase(expectedTotal > 0 ? baseTotal * ((expectedTotal - creditApplied) / expectedTotal) : 0);
    const commissionTotal = round2(rows.reduce((sum, r) => sum + r.commission_amount, 0));
    const grandTotal = round2(expectedTotal - creditApplied + deliveryTotal);
    const expectedKobo = Math.round(grandTotal * 100);
    if (body.data.amount < expectedKobo) {
      throw new Error("Paid amount does not match verified cart total");
    }

    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        customer_id: context.userId,
        customer_email: data.customerEmail,
        customer_name: data.customerName,
        total_amount: grandTotal,
        items_subtotal: expectedTotal,
        delivery_total: deliveryTotal,
        credit_applied: creditApplied,
        credit_earned: creditEarned,
        commission_total: commissionTotal,
        status: "paid",
        currency: "NGN",
        payment_provider: "paystack",
        payment_reference: data.reference,
      })
      .select("id")
      .single();
    if (orderErr || !order) throw new Error(orderErr?.message ?? "Failed to create order");

    const itemsRows = rows.map((r) => ({ order_id: order.id, ...r }));
    const { error: itemsErr } = await supabaseAdmin.from("order_items").insert(itemsRows as never);
    if (itemsErr) throw new Error(itemsErr.message);

    // Credit: spend first (validated above), then earn 5% of seller base paid.
    await spendCredit(supabaseAdmin as never, context.userId, order.id, creditApplied);
    await earnCredit(supabaseAdmin as never, context.userId, order.id, creditEarned);
    if (creditEarned > 0) {
      await supabaseAdmin.from("notifications").insert({
        user_id: context.userId, title: "You earned JFT credit 🎉",
        body: `₦${creditEarned.toLocaleString()} credit is in your account — use it on your next order. Pay on JFT, get 5% back.`,
        url: "/orders", type: "credit",
      });
    }


    // Dispatch: one delivery job per store, to selected company (or open pool).
    const dispatchRows = Array.from(new Set(rows.map((r) => r.seller_id))).map((sellerId) => ({
      order_id: order.id, seller_id: sellerId, company_id: company?.id ?? null,
      status: "pending", area: data.deliveryArea ?? null,
      delivery_address: data.deliveryAddress, customer_phone: data.customerPhone,
      delivery_fee: feePerStore,
      commission: Math.round(feePerStore * 0.1 * 100) / 100,
      company_earning: Math.round(feePerStore * 0.9 * 100) / 100,
    }));
    const { data: dispatched } = await supabaseAdmin.from("deliveries")
      .insert(dispatchRows).select("id, tracking_code");
    if (dispatched?.length) {
      await supabaseAdmin.from("delivery_events").insert(dispatched.map((d) => ({
        delivery_id: d.id, status: "pending",
        note: company ? `Dispatch sent to ${company.name}` : "Waiting for a logistics company",
        created_by: context.userId,
      })));
      if (company) {
        await supabaseAdmin.from("notifications").insert({
          user_id: company.user_id, title: "New delivery job",
          body: `${data.deliveryArea ?? "Port Harcourt"} · ${data.deliveryAddress} · fee ₦${feePerStore.toLocaleString()} per store`,
          url: "/logistics", type: "delivery",
        });
      }
    }

    // Notify sellers with contact info
    const sellerIds = Array.from(new Set(rows.map((r) => r.seller_id)));
    const { data: sellers } = await supabaseAdmin
      .from("sellers")
      .select("id, user_id, business_name")
      .in("id", sellerIds);
    if (sellers && sellers.length) {
      const notifs = sellers.map((s) => ({
        user_id: s.user_id,
        title: "New paid order",
        body: `${data.customerName} (${data.customerPhone}) just paid for items from ${s.business_name}. Deliver to: ${data.deliveryAddress}${data.deliveryLat != null && data.deliveryLng != null ? ` — exact location: https://www.google.com/maps?q=${data.deliveryLat},${data.deliveryLng}` : ""}`,
        url: "/dashboard",
        type: "order",
      }));
      await supabaseAdmin.from("notifications").insert(notifs);
      try {
        const { sendPushToUsers } = await import("./push.server");
        await Promise.all(
          notifs.map((n) =>
            sendPushToUsers([n.user_id], { title: n.title, body: n.body, url: n.url, tag: "order" }),
          ),
        );
      } catch (e) {
        console.error("push send failed", e);
      }
    }


    return { ok: true, orderId: order.id, duplicate: false, creditEarned, creditApplied };
  });

export const getOrderSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { orderId: string }) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("id, customer_id, customer_name, customer_email, total_amount, currency, status, payment_reference, created_at")
      .eq("id", data.orderId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!order) throw new Error("Order not found");
    if (order.customer_id !== context.userId) throw new Error("Forbidden");
    const { data: items } = await supabaseAdmin
      .from("order_items")
      .select("id, product_name, quantity, price_at_purchase, seller_id, original_price, negotiated_price, price_reduction")
      .eq("order_id", order.id);
    return { order, items: items ?? [] };
  });
