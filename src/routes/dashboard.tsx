import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { PageShell } from "@/components/site-shell";
import { CopyStoreLink } from "@/components/copy-store-link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ProductManager } from "@/components/dashboard/product-manager";
import { SubscriptionBilling, FrozenBanner } from "@/components/dashboard/subscription-billing";
import { StoreSettings } from "@/components/dashboard/store-settings";
import { SellerMessages } from "@/components/dashboard/seller-messages";
import { useUnreadMessages } from "@/lib/use-unread";
import { baseFromDisplay } from "@/lib/cashback";
import { UnreadBadge } from "@/components/unread-badge";
import { useOnboarding } from "@/lib/onboarding";
import { GlassOnboarding } from "@/components/onboarding/glass-onboarding";
import { PackagePlus, Palette, MessageSquare, ShoppingBag, Clock, Eye } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sellerDeliveries } from "@/lib/deliveries.functions";
import { DeliveryTimeline, type Delivery } from "@/components/delivery";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Seller dashboard — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Manage your products, store theme, orders, and buyer messages." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Seller dashboard — JFT STORES — MARKETPLACE" },
      { property: "og:description", content: "Manage your products, store theme, orders, and buyer messages." },
    ],
  }),
  component: DashboardPage,
});

type Seller = {
  id: string; user_id: string; business_name: string; slug: string; status: string;
  description: string | null; whatsapp_number: string | null;
  logo_url: string | null; banner_url: string | null; theme_id: string | null;
  category: string | null; categories: string[] | null;
  trial_ends_at: string | null; subscription_plan: string | null;
  subscription_period_end: string | null; subscription_status: string | null;
};
type OrderItem = {
  id: string; product_name: string; quantity: number;
  price_at_purchase: number; seller_net: number | null; commission_amount: number | null; fulfilled: boolean; created_at: string; order_id: string;
};

function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [seller, setSeller] = useState<Seller | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [deliveries, setDeliveries] = useState<Record<string, Delivery>>({});
  const fetchDeliveries = useServerFn(sellerDeliveries);
  const [ready, setReady] = useState(false);
  const { sellerTotal } = useUnreadMessages();

  const loadSeller = useCallback(async (uid: string) => {
    const { data: s } = await supabase
      .from("sellers")
      .select("id, user_id, business_name, slug, status, description, whatsapp_number, logo_url, banner_url, theme_id, category, categories, trial_ends_at, subscription_plan, subscription_period_end, subscription_status")
      .eq("user_id", uid)
      .maybeSingle();
    if (!s) { navigate({ to: "/sell", replace: true }); return null; }
    setSeller(s as Seller);
    const { data: oi } = await supabase
      .from("order_items")
      .select("id, product_name, quantity, price_at_purchase, seller_net, commission_amount, fulfilled, created_at, order_id")
      .eq("seller_id", s.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setItems((oi ?? []) as unknown as OrderItem[]); // seller_net arrives with cashback SQL
    try {
      const ds = await fetchDeliveries();
      setDeliveries(Object.fromEntries((ds as Delivery[]).map((d) => [d.order_id, d])));
    } catch { /* deliveries table arrives with phase 3 SQL; orders still show */ }
    setReady(true);
    return s as Seller;
  }, [navigate, fetchDeliveries]);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/login", replace: true }); return; }
    void loadSeller(user.id);
  }, [user, loading, navigate, loadSeller]);

  async function toggleFulfilled(it: OrderItem) {
    const { error } = await supabase
      .from("order_items")
      .update({ fulfilled: !it.fulfilled })
      .eq("id", it.id);
    if (!error) setItems((prev) => prev.map((x) => x.id === it.id ? { ...x, fulfilled: !x.fulfilled } : x));
  }

  if (loading || !ready) return <PageShell><div className="mx-auto max-w-5xl px-4 py-12">Loading…</div></PageShell>;
  if (!seller) return null;

  return (
    <PageShell>
      <section className="mx-auto max-w-5xl space-y-5 px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <DashboardOnboarding sellerStatus={seller.status} />
        <header className="ankara-pattern relative overflow-hidden rounded-[2rem] p-5 text-white shadow-md sm:p-6">
          {seller.banner_url && (
            <>
              <img src={seller.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover object-[75%_20%] opacity-40" />
              <div className="absolute inset-0 bg-gradient-to-r from-[var(--brand-green-deep)] via-[var(--brand-green-deep)]/85 to-transparent" />
            </>
          )}
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/15 ring-1 ring-white/40 sm:h-20 sm:w-20">
                {seller.logo_url ? (
                  <img src={seller.logo_url} alt={seller.business_name} className="h-full w-full object-cover" />
                ) : (
                  <span className="font-serif text-3xl font-bold">{seller.business_name[0]}</span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-serif text-3xl leading-tight sm:text-4xl">{seller.business_name}</h1>
                <p className="mt-0.5 text-sm text-white/85">Seller dashboard</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-[var(--brand-green-deep)] shadow-sm">
                    <span className={`h-2 w-2 rounded-full ${seller.status === "approved" ? "bg-green-500" : "bg-[var(--brand-orange)]"}`} />
                    Status: {seller.status === "approved" ? "Approved — live" : seller.status === "rejected" ? "Rejected" : "Pending review"}
                  </span>
                  {seller.status === "approved" && (
                    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[var(--brand-orange)] px-3 py-1 text-xs font-bold text-white shadow-sm">
                      Active &amp; Live — Highly Recommended
                    </span>
                  )}
                </div>
                {seller.status !== "approved" && seller.status !== "rejected" && (
                  <p className="mt-2 max-w-md text-xs text-white/90">Your store is pending review — add products, photos and your theme now; everything shows to buyers once approved.</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button asChild className="h-11 rounded-full bg-[var(--brand-orange)] px-5 font-semibold text-white shadow-md shadow-orange-950/30 hover:bg-[oklch(0.62_0.19_45)]">
                <Link to="/store/$slug" params={{ slug: seller.slug }}>{seller.status === "approved" ? "View storefront" : "Preview my store (only you)"}</Link>
              </Button>
              <CopyStoreLink slug={seller.slug} storeName={seller.business_name} dark />
            </div>
          </div>
        </header>

        <FrozenBanner seller={seller} />

        {seller.status !== "approved" && seller.status !== "rejected" && (
          <div className="rounded-3xl border border-[var(--brand-orange)]/60 bg-[oklch(0.98_0.02_70)] p-5 shadow-sm">
            <p className="flex items-center gap-2 font-serif text-xl text-[var(--brand-green-deep)]">
              <Clock className="h-5 w-5 text-[var(--brand-orange)]" /> Your store is pending review
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              We are reviewing your store. You do not need to wait: add your products, profile
              and cover photos, and pick your theme now. Buyers cannot see your store or
              products yet — once your store is approved, everything you added will show to
              buyers automatically.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild className="h-10 rounded-full bg-[var(--brand-orange)] px-4 font-semibold text-white hover:bg-[oklch(0.62_0.19_45)]">
                <a href="/dashboard">Add products</a>
              </Button>
              <Button asChild variant="outline" className="h-10 rounded-full border-[var(--brand-green)] px-4 font-semibold text-[var(--brand-green-deep)]">
                <a href="/dashboard?tab=settings">Photos &amp; theme</a>
              </Button>
              <Button asChild variant="outline" className="h-10 rounded-full border-[var(--brand-green)] px-4 font-semibold text-[var(--brand-green-deep)]">
                <Link to="/store/$slug" params={{ slug: seller.slug }}><Eye className="mr-1.5 h-4 w-4" /> Preview my store</Link>
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Preview is only visible to you while pending — your public shop link opens for buyers after approval.</p>
          </div>
        )}

        {(!seller.logo_url || !seller.banner_url) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--brand-orange)]/50 bg-[oklch(0.98_0.02_70)] p-4 shadow-sm">
            <p className="text-sm font-semibold text-[var(--brand-green-deep)]">
              Add your {!seller.logo_url && !seller.banner_url ? "profile picture and cover photo" : !seller.logo_url ? "profile picture" : "cover photo"} so buyers recognise your shop — generic stores get skipped.
            </p>
            <Button asChild className="h-10 rounded-full bg-[var(--brand-orange)] px-4 font-semibold text-white hover:bg-[oklch(0.62_0.19_45)]">
              <a href="/dashboard?tab=settings">Add photos</a>
            </Button>
          </div>
        )}

        <Tabs defaultValue={typeof window !== "undefined" && ["messages", "orders", "settings", "billing"].includes(new URLSearchParams(window.location.search).get("tab") ?? "") ? (new URLSearchParams(window.location.search).get("tab") as string) : "products"} className="w-full">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 shadow-sm">
            <TabsTrigger value="products" className="rounded-full px-4 py-2 font-semibold data-[state=active]:bg-[var(--brand-green)] data-[state=active]:text-white">Products</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-full px-4 py-2 font-semibold data-[state=active]:bg-[var(--brand-green)] data-[state=active]:text-white">Store &amp; theme</TabsTrigger>
            <TabsTrigger value="messages" className="gap-2 rounded-full px-4 py-2 font-semibold data-[state=active]:bg-[var(--brand-green)] data-[state=active]:text-white">
              Messages
              <UnreadBadge count={sellerTotal} />
            </TabsTrigger>
            <TabsTrigger value="billing" className="rounded-full px-4 py-2 font-semibold data-[state=active]:bg-[var(--brand-green)] data-[state=active]:text-white">Billing</TabsTrigger>
            <TabsTrigger value="orders" className="rounded-full px-4 py-2 font-semibold data-[state=active]:bg-[var(--brand-green)] data-[state=active]:text-white">Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="mt-6">
            <ProductManager sellerId={seller.id} shopPending={seller.status !== "approved"} storeCategories={seller.categories?.length ? seller.categories : seller.category ? [seller.category] : []} />
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <StoreSettings seller={seller} onChange={() => user && loadSeller(user.id)} />
          </TabsContent>

          <TabsContent value="messages" className="mt-6">
            <h2 className="mb-3 font-serif text-xl text-[var(--brand-green-deep)]">Customer <em className="text-[var(--brand-orange)]">messages</em></h2>
            <SellerMessages initialOpen={typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("c") : null} />
          </TabsContent>

          <TabsContent value="billing" className="mt-6">
            <h2 className="mb-3 font-serif text-xl text-[var(--brand-green-deep)]">Shop <em className="text-[var(--brand-orange)]">subscription</em></h2>
            <SubscriptionBilling seller={seller} email={user?.email ?? ""} onRenewed={() => user && loadSeller(user.id)} />
          </TabsContent>

          <TabsContent value="orders" className="mt-6">
            <h2 className="mb-3 font-serif text-xl text-[var(--brand-green-deep)]">Recent <em className="text-[var(--brand-orange)]">orders</em> ({items.length})</h2>
            {items.length === 0 ? (
              <Card className="rounded-3xl border-dashed shadow-sm"><CardContent className="p-8 text-center text-sm text-muted-foreground">No orders yet. Share your storefront link — your first sale is coming.</CardContent></Card>
            ) : (
              <div className="space-y-4">
                {Object.entries(items.reduce<Record<string, OrderItem[]>>((acc, it) => {
                  (acc[it.order_id] ??= []).push(it);
                  return acc;
                }, {})).map(([orderId, orderItems]) => (
                  <div key={orderId} className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">
                      Order {orderId.slice(0, 8)}… · {new Date(orderItems[0].created_at).toLocaleDateString()} · ₦{orderItems.reduce((sum, it) => sum + Number(it.price_at_purchase) * it.quantity, 0).toLocaleString()}
                    </p>
                    {(() => { const gross = orderItems.reduce((sum, it) => sum + Number(it.price_at_purchase) * it.quantity, 0); const net = orderItems.reduce((sum, it) => sum + (it.seller_net != null ? Number(it.seller_net) : baseFromDisplay(Number(it.price_at_purchase) * it.quantity)), 0); return (
                      <p className="text-xs font-semibold text-[var(--brand-green-deep)]">
                        Buyer paid ₦{gross.toLocaleString()} — you receive ₦{net.toLocaleString()}
                      </p>); })()}
                    <ul className="divide-y divide-border">
                      {orderItems.map((it) => (
                        <li key={it.id} className="flex items-center justify-between py-2.5 text-sm gap-3">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{it.product_name}</p>
                            <p className="text-xs text-muted-foreground">× {it.quantity} · ₦{(Number(it.price_at_purchase) * it.quantity).toLocaleString()}</p>
                          </div>
                          <Button size="sm" variant={it.fulfilled ? "ghost" : "outline"} onClick={() => toggleFulfilled(it)} className={it.fulfilled ? "rounded-full font-semibold text-[var(--brand-green)]" : "rounded-full border-[var(--brand-green)] font-semibold text-[var(--brand-green-deep)] hover:bg-[oklch(0.95_0.03_150)]"}>
                            {it.fulfilled ? "Fulfilled ✓" : "Mark fulfilled"}
                          </Button>
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-2xl border border-border p-3">
                      <p className="mb-2 text-sm font-semibold">Logistics company delivery — have the items ready for pickup</p>
                      <DeliveryTimeline delivery={deliveries[orderId] ?? null} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </PageShell>
  );
}

function DashboardOnboarding({ sellerStatus }: { sellerStatus: string }) {
  const key = `onboarding.dashboard.${sellerStatus}.v2`;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(key)) setTimeout(() => setOpen(true), 800);
    } catch { setOpen(true); }
  }, [key]);
  const complete = () => {
    try { localStorage.setItem(key, "1"); } catch {}
    setOpen(false);
  };
  const steps = sellerStatus === "approved"
    ? [
        { icon: <PackagePlus className="h-6 w-6" />, eyebrow: "Dashboard", title: "You're live! Highly Recommended", desc: "You're part of the active community — verified, live and highly recommended. Keep it fresh — add products weekly and stay top-ranked.", accent: "linear-gradient(135deg, oklch(0.85 0.14 85), oklch(0.90 0.12 75))", bullet: ["Add products weekly", "Orders update fulfillment", "Messages = negotiation + brand recall"] },
        { icon: <Palette className="h-6 w-6" />, eyebrow: "Theme", title: "Make it yours", desc: "Store & theme tab — banner, logo, palette. Scoped CSS, live preview.", accent: "linear-gradient(135deg, oklch(0.82 0.16 40), oklch(0.85 0.14 85))" },
        { icon: <MessageSquare className="h-6 w-6" />, eyebrow: "Messages", title: "Never miss a chat", desc: "Customers message from your storefront. Reply fast — WhatsApp fallback is built in.", accent: "linear-gradient(135deg, oklch(0.88 0.13 250), oklch(0.92 0.10 85))" },
        { icon: <ShoppingBag className="h-6 w-6" />, eyebrow: "Orders", title: "Fulfill in one click", desc: "Recent orders grouped by store. Mark fulfilled, track revenue.", accent: "linear-gradient(135deg, oklch(0.90 0.12 150), oklch(0.88 0.13 250))" },
      ]
    : [
        { icon: <PackagePlus className="h-6 w-6" />, eyebrow: "Pending review", title: "Your store is pending review", desc: "Add products, photos and your theme now while we review — everything shows to buyers once approved.", accent: "linear-gradient(135deg, oklch(0.88 0.13 250), oklch(0.92 0.10 85))", bullet: ["Add products with photos", "Set WhatsApp number", "Pick a theme"] },
      ];
  return <GlassOnboarding open={open} steps={steps as any} ctaLabel="Go to products" onComplete={complete} onSkip={complete} />;
}
