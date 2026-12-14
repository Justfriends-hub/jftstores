import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

// Follow a seller (public.store_follows, logic-account-settings.sql).
// Table not in generated types yet — narrow cast like price_watches.
type Follows = { from: (table: "store_follows") => any };
const follows = () => (supabase as unknown as Follows).from("store_follows");

export function FollowStoreButton({ sellerId, sellerName }: { sellerId: string; sellerName: string }) {
  const { user } = useAuth();
  const [following, setFollowing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) { setFollowing(false); return; }
    let cancelled = false;
    void follows().select("seller_id").eq("user_id", user.id).eq("seller_id", sellerId).maybeSingle()
      .then(({ data }: any) => { if (!cancelled) setFollowing(!!data); })
      .catch(() => { if (!cancelled) setFollowing(false); });
    return () => { cancelled = true; };
  }, [user, sellerId]);

  const base = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold shadow-sm transition disabled:opacity-60";

  if (!user) {
    return (
      <Link to="/login" className={`${base} bg-white/10 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/20`}>
        <Heart className="h-4 w-4" /> Follow store
      </Link>
    );
  }

  async function toggle() {
    if (!user || busy || following === null) return;
    setBusy(true);
    try {
      if (following) {
        const { error } = await follows().delete().eq("user_id", user.id).eq("seller_id", sellerId);
        if (error) throw error;
        setFollowing(false);
        toast.success(`Unfollowed ${sellerName}`);
      } else {
        const { error } = await follows().insert({ user_id: user.id, seller_id: sellerId });
        if (error && !String(error.message).includes("duplicate")) throw error;
        setFollowing(true);
        toast.success(`Following ${sellerName} — find it in your account`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update follow");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button" onClick={toggle} disabled={busy || following === null} aria-pressed={!!following}
      className={following
        ? `${base} bg-[var(--brand-orange)] font-bold text-white hover:opacity-95`
        : `${base} bg-white/10 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/20`}
    >
      <Heart className={`h-4 w-4 ${following ? "fill-white" : ""}`} />
      {following ? "Following" : "Follow store"}
    </button>
  );
}
