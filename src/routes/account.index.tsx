import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Bell, ChevronRight, Clock, Heart, Inbox, LogOut, Mail, MapPin,
  Settings, ShieldCheck, ShoppingBag, Star, Store, TicketPercent, User,
} from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Card, CardContent } from "@/components/ui/card";
import { CreditWallet } from "@/components/credit-wallet";
import { AccountHelpButtons } from "@/components/account-hub";
import { CopyStoreLink } from "@/components/copy-store-link";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

// Account hub: welcome + credit + menu rows only. Every row taps into
// its own sub-page (Jumia-style) — nothing is dumped on this page.
export const Route = createFileRoute("/account/")({
  component: AccountHubPage,
});

function Row({ to, icon: Icon, label, sub, badge }: {
  to: string; icon: typeof Store; label: string; sub?: string; badge?: number;
}) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-muted/60">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[oklch(0.95_0.03_150)] text-[var(--brand-green)]">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      {badge != null && badge > 0 && (
        <span className="shrink-0 rounded-full bg-[var(--brand-orange)] px-2 py-0.5 text-[10px] font-bold text-white">
          {badge} new
        </span>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">{children}</h2>
  );
}

function AccountHubPage() {
  const { user, loading, hasStore, myStore, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (loading || !user) return;
    void supabase.from("profiles").select("full_name,avatar_url" as never).eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        const p = (data ?? {}) as { full_name?: string | null; avatar_url?: string | null };
        setName(p.full_name ?? null);
        setAvatarUrl(p.avatar_url ?? null);
      });
    void supabase.from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("is_read", false)
      .then(({ count }) => setUnread(count ?? 0));
  }, [user, loading]);

  if (loading || !user) {
    return <PageShell><div className="mx-auto max-w-3xl px-4 py-12">Loading…</div></PageShell>;
  }

  const displayName = name || (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "Your account";
  const avatar = avatarUrl || (user.user_metadata?.avatar_url as string | undefined) || "/avatar.jpg";

  return (
    <PageShell>
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <h1 className="font-serif text-[28px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">
          Your <em className="text-[var(--brand-orange)]">account</em>
        </h1>

        {/* Welcome */}
        <Card className="rounded-3xl shadow-sm">
          <CardContent className="flex items-center gap-4 p-5">
            <img src={avatar} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-[var(--brand-orange)]/50" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate font-serif text-xl text-[var(--brand-green-deep)]">
                <User className="h-5 w-5 shrink-0 text-[var(--brand-orange)]" /> Welcome, {displayName}!
              </p>
              <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                <Mail className="h-4 w-4 shrink-0" /> {user.email}
              </p>
              {hasStore && myStore && (
                <>
                  <p className="mt-1 text-xs font-semibold text-[var(--brand-green)]">
                    Store owner · {myStore.business_name}
                    {myStore.status !== "approved" && " · pending review"}
                  </p>
                  <p className="mt-2 flex flex-wrap items-center gap-2">
                    <CopyStoreLink slug={myStore.slug} storeName={myStore.business_name} />
                    <span className="truncate text-xs text-muted-foreground">jftstores.shop/store/{myStore.slug}</span>
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Credit balance */}
        <Link to="/account/vouchers" className="block transition hover:opacity-95" aria-label="Vouchers and credit">
          <CreditWallet />
        </Link>

        <AccountHelpButtons />

        {/* My account */}
        <GroupTitle>My JFT account</GroupTitle>
        <Card className="overflow-hidden rounded-3xl shadow-sm">
          <CardContent className="divide-y divide-border p-0">
            <Row to="/orders" icon={ShoppingBag} label="Orders" sub="Track orders, confirm delivery" />
            <Row to="/messages" icon={Inbox} label="Inbox" sub="Chats with stores and buyers" />
            <Row to="/account/notifications" icon={Bell} label="Notifications" sub="Order, offer and price-drop alerts" badge={unread} />
            <Row to="/account/ratings" icon={Star} label="Ratings & reviews" />
            <Row to="/account/vouchers" icon={TicketPercent} label="Vouchers & credit" sub="5% cashback on every purchase" />
            <Row to="/account/wishlist" icon={Heart} label="Wishlist" sub="Saved products & price-drop alerts" />
            <Row to="/account/followed" icon={Store} label="Followed sellers" />
            <Row to="/account/recent" icon={Clock} label="Recently viewed" />
            {hasStore ? (
              <Row to="/dashboard" icon={Store} label="My store" sub={myStore ? `${myStore.business_name} — products, offers, billing` : "Products, offers, billing"} />
            ) : (
              <Row to="/sell" icon={Store} label="Open a store" sub="First month free, then ₦5,000/month" />
            )}
            {isAdmin && <Row to="/admin" icon={Settings} label="Admin panel" />}
          </CardContent>
        </Card>

        {/* My settings */}
        <GroupTitle>My settings</GroupTitle>
        <Card className="overflow-hidden rounded-3xl shadow-sm">
          <CardContent className="divide-y divide-border p-0">
            <Row to="/account/address" icon={MapPin} label="Address book" sub="Saved Port Harcourt delivery address" />
            <Row to="/account/profile" icon={User} label="Profile" sub="Name, phone, photo, password" />
            <Row to="/account/management" icon={Settings} label="Account management" sub="Store settings, terms, close account" />
            <Row to="/account/notifications" icon={Bell} label="Notification preferences" sub="Email alerts on or off" />
            <Row to="/privacy" icon={ShieldCheck} label="Privacy policy" />
          </CardContent>
        </Card>

        <button
          type="button"
          onClick={() => { void signOut().then(() => navigate({ to: "/", replace: true })); }}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-3 text-sm font-semibold text-destructive shadow-sm transition hover:bg-muted/60"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </section>
    </PageShell>
  );
}
