// Price-drop notifications (logic phase 5).
import { displayPrice } from "@/lib/cashback";
// The in-app notification itself is created by the database trigger in
// logic-phase5-price-drop.sql whenever a product price drops, so it works
// no matter which screen edited the price. This server function is only
// the best-effort Web Push companion: the seller's dashboard calls it
// right after saving a lower price, and it pushes to the watchers the
// trigger just notified. It never creates notifications itself, so it
// cannot double-notify, and it never throws to the seller.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  productId: z.string().uuid(),
  oldPrice: z.number().nonnegative(),
  newPrice: z.number().nonnegative(),
});

export const sendPriceDropPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => input.parse(d))
  .handler(async ({ data, context }) => {
    try {
      if (data.newPrice >= data.oldPrice) return { ok: true, pushed: 0 };
      if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
        return { ok: true, pushed: 0 };
      }
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      // Only the owning seller may trigger push for their product, and
      // only when the live price really is the new lower price.
      const { data: product } = await supabaseAdmin
        .from("products")
        .select("id, name, price, seller_id")
        .eq("id", data.productId)
        .maybeSingle();
      if (!product || Number(product.price) !== data.newPrice) {
        return { ok: true, pushed: 0 };
      }
      const { data: seller } = await supabaseAdmin
        .from("sellers")
        .select("id, business_name")
        .eq("id", product.seller_id)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!seller) return { ok: true, pushed: 0 };

      // Watchers the trigger notified about this exact new price in the
      // last 10 minutes (price_watches is not in generated types yet).
      const sb = supabaseAdmin as unknown as { from: (t: string) => any };
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: rows } = await sb
        .from("price_watches")
        .select("user_id")
        .eq("product_id", data.productId)
        .eq("last_notified_price", data.newPrice)
        .gte("last_notified_at", since);
      const userIds = Array.from(
        new Set(((rows ?? []) as { user_id: string }[]).map((r) => r.user_id)),
      );
      if (userIds.length === 0) return { ok: true, pushed: 0 };

      const { sendPushToUsers } = await import("./push.server");
      await sendPushToUsers(userIds, {
        title: "Price drop 📉",
        body: `${product.name} at ${seller.business_name}: ₦${displayPrice(data.oldPrice).toLocaleString()} → ₦${displayPrice(data.newPrice).toLocaleString()}. Tap to view.`,
        url: `/product/${data.productId}`,
        tag: `price-drop-${data.productId}`,
      });
      return { ok: true, pushed: userIds.length };
    } catch (e) {
      console.error("price-drop push failed", e);
      return { ok: true, pushed: 0 };
    }
  });
