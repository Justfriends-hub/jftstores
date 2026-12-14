import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, BellRing } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

// Phase 5: "Notify me if price drops" toggle on the product page.
// Writes one row to public.price_watches (logic-phase5-price-drop.sql);
// a database trigger on products.price creates the in-app notification
// when the seller lowers the price. The table is not in the generated
// Supabase types yet (regenerate types after the SQL runs live), so the
// queries below go through a narrow cast instead of editing types.ts.
type PriceWatches = {
  from: (table: "price_watches") => any;
};
const watches = () => (supabase as unknown as PriceWatches).from("price_watches");

export function PriceDropWatch({ productId, price }: { productId: string; price: number }) {
  const { user } = useAuth();
  const [watching, setWatching] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) { setWatching(false); return; }
    let cancelled = false;
    void (async () => {
      const { data } = await watches()
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle();
      if (!cancelled) setWatching(!!data);
    })();
    return () => { cancelled = true; };
  }, [user, productId]);

  const base =
    "mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold shadow-sm transition disabled:opacity-60";

  if (!user) {
    return (
      <Link
        to="/login"
        className={`${base} border border-[var(--brand-orange)] text-[var(--brand-green-deep)] hover:bg-orange-50`}
      >
        <Bell className="h-4 w-4 text-[var(--brand-orange)]" />
        Notify me if price drops
      </Link>
    );
  }

  async function toggle() {
    if (!user || busy || watching === null) return;
    setBusy(true);
    try {
      if (watching) {
        const { error } = await watches()
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", productId);
        if (error) throw error;
        setWatching(false);
        toast.success("Price-drop alerts off for this product");
      } else {
        // watched_price is stamped by the database from the live product
        // price; the value sent here is only to satisfy the column.
        const { error } = await watches().insert({
          user_id: user.id,
          product_id: productId,
          watched_price: price,
        });
        if (error && !String(error.message).includes("duplicate")) throw error;
        setWatching(true);
        toast.success("We'll notify you if the price drops 📉");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update price-drop alert");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || watching === null}
      aria-pressed={!!watching}
      className={
        watching
          ? `${base} bg-[var(--brand-orange)] font-bold text-white shadow-md shadow-orange-950/20 hover:opacity-95`
          : `${base} border border-[var(--brand-orange)] text-[var(--brand-green-deep)] hover:bg-orange-50`
      }
    >
      {watching ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4 text-[var(--brand-orange)]" />}
      {watching ? "Watching — we'll tell you if it drops" : "Notify me if price drops"}
    </button>
  );
}
