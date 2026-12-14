import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Clock, Heart, HelpCircle, MessageCircle, Star, Store, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { displayPrice } from "@/lib/cashback";
import { optimizedImageUrl } from "@/lib/cloudinary";
import { recentProductIds } from "@/lib/recently-viewed";

// JFT account hub sections (structure inspired by big-marketplace account
// pages, JFT design throughout): wishlist = price-drop watches,
// followed sellers = store_follows, recently viewed = this device.

type ProductLite = {
  id: string; name: string; price: number; images: string[] | null;
  sellers?: { business_name: string; slug: string } | null;
};
type FollowedSeller = { id: string; business_name: string; slug: string; logo_url: string | null; category: string | null };

const naira = (n: number) => `₦${n.toLocaleString()}`;

function Section({ id, icon: Icon, title, children }: {
  id: string; icon: typeof Heart; title: string; children: React.ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-24 rounded-3xl shadow-sm">
      <CardContent className="space-y-3 p-5">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          <Icon className="h-4 w-4" /> {title}
        </h2>
        {children}
      </CardContent>
    </Card>
  );
}

function ProductRow({ p, onRemove }: { p: ProductLite; onRemove?: () => void }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <Link to="/product/$id" params={{ id: p.id }} className="flex min-w-0 flex-1 items-center gap-3 transition hover:opacity-80">
        {p.images?.[0] ? (
          <img src={optimizedImageUrl(p.images[0], 160)} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Store className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{p.name}</span>
          <span className="block text-xs text-muted-foreground">
            {p.sellers?.business_name ? `${p.sellers.business_name} · ` : ""}
            <span className="font-semibold text-[var(--brand-green)]">{naira(displayPrice(Number(p.price)))}</span>
          </span>
        </span>
      </Link>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${p.name}`}
          className="shrink-0 rounded-full p-2 text-muted-foreground transition hover:bg-muted/60 hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}

const empty = (text: string, to: string, cta: string) => (
  <div className="space-y-2">
    <p className="text-sm text-muted-foreground">{text}</p>
    <Link to={to} className="inline-block rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-muted/60">
      {cta}
    </Link>
  </div>
);

function useWishlist(userId: string) {
  const [wishlist, setWishlist] = useState<ProductLite[] | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        const watches = (supabase as unknown as { from: (t: string) => any }).from("price_watches");
        const { data: rows } = await watches.select("product_id").eq("user_id", userId)
          .order("created_at", { ascending: false }).limit(24).catch(() => ({ data: null }));
        const ids = (rows ?? []).map((r: any) => r.product_id as string);
        if (!ids.length) { setWishlist([]); return; }
        const { data } = await supabase.from("products")
          .select("id,name,price,images,sellers(business_name,slug)")
          .in("id", ids).eq("is_active", true);
        const byId = new Map((data ?? []).map((p: any) => [p.id, p]));
        setWishlist(ids.map((id) => byId.get(id)).filter(Boolean) as ProductLite[]);
      } catch { setWishlist((w) => w ?? []); }
    })();
  }, [userId]);
  async function removeWatch(p: ProductLite) {
    const watches = (supabase as unknown as { from: (t: string) => any }).from("price_watches");
    const { error } = await watches.delete().eq("user_id", userId).eq("product_id", p.id);
    if (error) { toast.error(error.message); return; }
    setWishlist((w) => (w ?? []).filter((x) => x.id !== p.id));
    toast.success("Removed from wishlist");
  }
  return { wishlist, removeWatch };
}

function useFollowed(userId: string) {
  const [followed, setFollowed] = useState<FollowedSeller[] | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        const follows = (supabase as unknown as { from: (t: string) => any }).from("store_follows");
        const { data: frows } = await follows
          .select("seller_id,sellers(id,business_name,slug,logo_url,category)")
          .eq("user_id", userId).order("created_at", { ascending: false })
          .catch(() => ({ data: null }));
        setFollowed(((frows ?? []).map((r: any) => r.sellers).filter(Boolean)) as FollowedSeller[]);
      } catch { setFollowed((f) => f ?? []); }
    })();
  }, [userId]);
  async function unfollow(s: FollowedSeller) {
    const follows = (supabase as unknown as { from: (t: string) => any }).from("store_follows");
    const { error } = await follows.delete().eq("user_id", userId).eq("seller_id", s.id);
    if (error) { toast.error(error.message); return; }
    setFollowed((f) => (f ?? []).filter((x) => x.id !== s.id));
    toast.success(`Unfollowed ${s.business_name}`);
  }
  return { followed, unfollow };
}

function useRecent() {
  const [recent, setRecent] = useState<ProductLite[] | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        const recentIds = recentProductIds();
        if (!recentIds.length) { setRecent([]); return; }
        const { data } = await supabase.from("products")
          .select("id,name,price,images,sellers(business_name,slug)")
          .in("id", recentIds).eq("is_active", true);
        const byId = new Map((data ?? []).map((p: any) => [p.id, p]));
        setRecent(recentIds.map((id) => byId.get(id)).filter(Boolean) as ProductLite[]);
      } catch { setRecent((r) => r ?? []); }
    })();
  }, []);
  return recent;
}

export function AccountHelpButtons() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/messages"
          className="flex items-center justify-center gap-2 rounded-full bg-[var(--brand-green)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">
          <MessageCircle className="h-4 w-4" /> Chat with stores
        </Link>
        <Link to="/help"
          className="flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-3 text-sm font-semibold shadow-sm transition hover:bg-muted/60">
          <HelpCircle className="h-4 w-4 text-[var(--brand-orange)]" /> Help &amp; support
        </Link>
      </div>
      <p className="-mt-2 px-1 text-xs text-muted-foreground">
        Prefer WhatsApp? Every store page has a WhatsApp chat button — see{" "}
        <Link to="/contact" className="font-semibold text-[var(--brand-green)] underline">Contact</Link>.
      </p>
    </>
  );
}

export function WishlistSection({ userId }: { userId: string }) {
  const { wishlist, removeWatch } = useWishlist(userId);
  return (
    <Section id="wishlist" icon={Heart} title="Wishlist">
      {wishlist === null ? <p className="text-sm text-muted-foreground">Loading…</p>
        : wishlist.length === 0
          ? empty("Nothing saved yet. Tap \u201cNotify me if price drops\u201d on any product and it lands here — we alert you when the price falls.", "/stores", "Browse stores")
          : <ul className="divide-y divide-border">{wishlist.map((p) => (
              <ProductRow key={p.id} p={p} onRemove={() => void removeWatch(p)} />))}</ul>}
    </Section>
  );
}

export function FollowedSection({ userId }: { userId: string }) {
  const { followed, unfollow } = useFollowed(userId);
  return (
    <Section id="followed" icon={Store} title="Followed sellers">
      {followed === null ? <p className="text-sm text-muted-foreground">Loading…</p>
        : followed.length === 0
          ? empty("You are not following any store yet. Open a store you like and tap \u201cFollow store\u201d.", "/stores", "Find stores to follow")
          : (
            <ul className="divide-y divide-border">
              {followed.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5">
                  <Link to="/store/$slug" params={{ slug: s.slug }}
                    className="flex min-w-0 flex-1 items-center gap-3 transition hover:opacity-80">
                    {s.logo_url ? (
                      <img src={optimizedImageUrl(s.logo_url, 160)} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[oklch(0.95_0.03_150)] font-serif text-lg font-bold text-[var(--brand-green)]">
                        {s.business_name[0]}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{s.business_name}</span>
                      {s.category && <span className="block text-xs text-muted-foreground">{s.category}</span>}
                    </span>
                  </Link>
                  <button type="button" onClick={() => void unfollow(s)}
                    className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold shadow-sm transition hover:bg-muted/60">
                    Unfollow
                  </button>
                </li>
              ))}
            </ul>
          )}
    </Section>
  );
}

export function RecentSection() {
  const recent = useRecent();
  return (
    <Section id="recent" icon={Clock} title="Recently viewed">
      {recent === null ? <p className="text-sm text-muted-foreground">Loading…</p>
        : recent.length === 0
          ? empty("Products you open will show here on this device, so you can jump back fast.", "/stores", "Start browsing")
          : <ul className="divide-y divide-border">{recent.map((p) => (
              <ProductRow key={p.id} p={p} />))}</ul>}
    </Section>
  );
}

export function RatingsSection() {
  return (
    <Section id="ratings" icon={Star} title="Ratings & reviews">
      <p className="text-sm text-muted-foreground">
        Star ratings are not live on JFT yet — we would rather launch them properly
        than show fake stars. For now, buyer protection covers every order paid
        through the website, and you can report a problem from your order.
      </p>
      <Link to="/orders"
        className="inline-block rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-muted/60">
        My orders
      </Link>
    </Section>
  );
}
