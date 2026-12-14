// Server functions for logistics tracking + proof of delivery (phase 3).
// Courier-agnostic: the seller updates status by hand; no courier, no fee.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uuid = z.string().uuid();
export const deliveryStatusEnum = z.enum([
  "preparing", "shipped", "out_for_delivery", "delivered", "failed", "cancelled",
]);
export type DeliveryStatus = z.infer<typeof deliveryStatusEnum>;

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  preparing: "Preparing your order",
  shipped: "On its way",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  failed: "Delivery failed",
  cancelled: "Delivery cancelled",
};

function clean(s: string, max = 500) {
  return s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
}

async function notify(userId: string | null, title: string, body: string, url: string) {
  if (!userId) return;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("notifications").insert({ user_id: userId, title, body, url, type: "delivery" });
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      const { sendPushToUsers } = await import("./push.server");
      await sendPushToUsers([userId], { title, body, url });
    }
  } catch (e) {
    console.error("delivery notify failed", e);
  }
}

/** Seller updates (or starts) the delivery for their items in an order. */
export const sellerUpdateDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      orderId: uuid,
      status: deliveryStatusEnum,
      note: z.string().max(500).optional(),
      proofPhotoUrl: z.string().url().max(1000).optional(),
      receivedBy: z.string().max(120).optional(),
      confirmationCode: z.string().max(12).optional(),
      riderName: z.string().max(80).optional(),
      riderPhone: z.string().max(30).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: seller } = await sb
      .from("sellers").select("id, business_name").eq("user_id", context.userId).maybeSingle();
    if (!seller) throw new Error("Only store owners can update delivery");

    const { data: items } = await sb
      .from("order_items").select("id").eq("order_id", data.orderId).eq("seller_id", seller.id).limit(1);
    if (!items?.length) throw new Error("This order has no items from your store");

    const { data: order } = await sb
      .from("orders").select("id, customer_id").eq("id", data.orderId).maybeSingle();
    if (!order) throw new Error("Order not found");

    const { data: existing } = await sb
      .from("deliveries").select("*").eq("order_id", data.orderId).eq("seller_id", seller.id).maybeSingle();

    if (data.confirmationCode && existing && clean(data.confirmationCode, 12) !== existing.confirmation_code) {
      throw new Error("That confirmation code does not match the buyer's code");
    }
    const orderRank: Record<string, number> = { preparing: 0, shipped: 1, out_for_delivery: 2, delivered: 3 };
    if (existing && data.status in orderRank && existing.status in orderRank && orderRank[data.status] < orderRank[existing.status]) {
      throw new Error("Delivery status cannot move backwards");
    }
    if (data.status === "delivered" && !data.proofPhotoUrl && !existing?.proof_photo_url && !data.confirmationCode) {
      throw new Error("Add a proof-of-delivery photo (or the buyer's confirmation code) before marking delivered");
    }
    if (existing?.buyer_confirmed_at && data.status !== "delivered") {
      throw new Error("Buyer already confirmed receipt — this delivery is closed");
    }

    const now = new Date().toISOString();
    const patch = {
      status: data.status,
      updated_at: now,
      ...(data.proofPhotoUrl ? { proof_photo_url: data.proofPhotoUrl } : {}),
      ...(data.receivedBy ? { received_by: clean(data.receivedBy, 120) } : {}),
      ...(data.riderName ? { rider_name: clean(data.riderName, 80) } : {}),
      ...(data.riderPhone ? { rider_phone: clean(data.riderPhone, 30) } : {}),
      ...(data.status === "delivered" ? { delivered_at: existing?.delivered_at ?? now } : {}),
    };

    let delivery = existing;
    if (existing) {
      const { data: updated, error } = await sb
        .from("deliveries").update(patch).eq("id", existing.id).select("*").single();
      if (error || !updated) throw new Error(error?.message ?? "Could not update delivery");
      delivery = updated;
    } else {
      const { data: created, error } = await sb
        .from("deliveries")
        .insert({ order_id: data.orderId, seller_id: seller.id, ...patch })
        .select("*").single();
      if (error || !created) throw new Error(error?.message ?? "Could not start delivery tracking");
      delivery = created;
    }

    const { error: evErr } = await sb.from("delivery_events").insert({
      delivery_id: delivery.id,
      status: data.status,
      note: data.note ? clean(data.note) : null,
      created_by: context.userId,
    });
    if (evErr) throw new Error(evErr.message);

    await notify(
      order.customer_id,
      `Delivery update from ${seller.business_name}`,
      `${DELIVERY_STATUS_LABELS[data.status]} · Tracking ${delivery.tracking_code}`,
      "/orders",
    );
    return { ok: true, delivery };
  });

/** Deliveries for the seller's store, keyed by order (dashboard orders tab). */
export const sellerDeliveries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: seller } = await sb
      .from("sellers").select("id").eq("user_id", context.userId).maybeSingle();
    if (!seller) return [];
    const { data } = await sb
      .from("deliveries").select("*").eq("seller_id", seller.id)
      .order("updated_at", { ascending: false }).limit(100);
    return data ?? [];
  });

/** Buyer view: every store-delivery across their orders, with history.
 *  Orders a seller has not started tracking yet come back as "preparing"
 *  placeholders (delivery: null) so the buyer still sees them. */
export const myDeliveries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: orders } = await sb
      .from("orders")
      .select("id, total_amount, status, created_at")
      .eq("customer_id", context.userId)
      .order("created_at", { ascending: false }).limit(50);
    if (!orders?.length) return [];

    const orderIds = orders.map((o) => o.id);
    const [{ data: items }, { data: deliveries }] = await Promise.all([
      sb.from("order_items")
        .select("id, order_id, seller_id, product_name, quantity, price_at_purchase, sellers(business_name, slug, logo_url)")
        .in("order_id", orderIds),
      sb.from("deliveries").select("*").in("order_id", orderIds),
    ]);
    const deliveryIds = (deliveries ?? []).map((d) => d.id);
    const { data: events } = deliveryIds.length
      ? await sb.from("delivery_events").select("*").in("delivery_id", deliveryIds)
          .order("created_at", { ascending: true })
      : { data: [] as never[] };

    type Group = {
      order: (typeof orders)[number];
      sellerId: string;
      storeName: string;
      storeSlug: string | null;
      items: { id: string; product_name: string; quantity: number; price_at_purchase: number }[];
      delivery: (typeof deliveries extends (infer T)[] | null ? T : never) | null;
      events: typeof events;
    };
    const groups = new Map<string, Group>();
    for (const it of items ?? []) {
      const key = `${it.order_id}:${it.seller_id}`;
      const seller = it.sellers as unknown as { business_name: string; slug: string } | null;
      if (!groups.has(key)) {
        const delivery = (deliveries ?? []).find(
          (d) => d.order_id === it.order_id && d.seller_id === it.seller_id,
        ) ?? null;
        groups.set(key, {
          order: orders.find((o) => o.id === it.order_id)!,
          sellerId: it.seller_id,
          storeName: seller?.business_name ?? "Store",
          storeSlug: seller?.slug ?? null,
          items: [],
          delivery,
          events: (events ?? []).filter((e) => e.delivery_id === delivery?.id),
        });
      }
      groups.get(key)!.items.push({
        id: it.id, product_name: it.product_name,
        quantity: Number(it.quantity), price_at_purchase: Number(it.price_at_purchase),
      });
    }
    return [...groups.values()].sort(
      (a, b) => +new Date(b.order.created_at) - +new Date(a.order.created_at),
    );
  });

/** Buyer proof of delivery: "I received it". */
export const confirmReceived = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ deliveryId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: delivery } = await sb
      .from("deliveries")
      .select("*, orders(customer_id), sellers(user_id, business_name)")
      .eq("id", data.deliveryId).maybeSingle();
    const customerId = (delivery?.orders as unknown as { customer_id: string } | null)?.customer_id;
    if (!delivery || customerId !== context.userId) throw new Error("Delivery not found");
    if (delivery.buyer_confirmed_at) return { ok: true, already: true };
    if (delivery.status === "cancelled") throw new Error("This delivery was cancelled");

    const now = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("deliveries").update({
      status: "delivered", buyer_confirmed_at: now,
      delivered_at: delivery.delivered_at ?? now, updated_at: now,
    }).eq("id", delivery.id);
    if (error) throw new Error(error.message);
    await supabaseAdmin.from("delivery_events").insert({
      delivery_id: delivery.id, status: "delivered",
      note: "Buyer confirmed: I received it", created_by: context.userId,
    });
    const seller = delivery.sellers as unknown as { user_id: string; business_name: string } | null;
    await notify(
      seller?.user_id ?? null,
      "Buyer confirmed delivery",
      `Tracking ${delivery.tracking_code} — buyer tapped "I received it".`,
      "/dashboard?tab=orders",
    );
    return { ok: true, already: false };
  });
