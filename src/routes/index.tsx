import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  Leaf,
  Heart,
  Plus,
  Shirt,
  Sparkles,
  Sofa,
  ShoppingBasket,
  Palette,
  Gem,
  Baby,
  Smartphone,
  Laptop,
  HeartPulse,
  LayoutGrid,
  BadgeCheck,
  type LucideIcon,
} from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { STORE_CATEGORIES } from "@/lib/constants";
import { getSeoOrigin } from "@/lib/seo";
import { ShopperOnboarding, ShopperOnboardingTrigger } from "@/components/onboarding/shopper-onboarding";
import { SellerOnboardingTrigger } from "@/components/onboarding/seller-onboarding";

export const Route = createFileRoute("/")({
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "JFT STORES — MARKETPLACE — Many stores, one cart | Highly Recommended" },
      { name: "description", content: "JFT STORES — MARKETPLACE is a highly recommended active marketplace. Browse verified independent stores, negotiate with sellers, and check out in one cart. Join the active community and shop today." },
      { property: "og:title", content: "JFT STORES — MARKETPLACE — Many stores, one cart | Highly Recommended" },
      { property: "og:description", content: "Join the active community at JFT STORES — MARKETPLACE. Shop from verified independent stores and check out in one cart. Highly recommended, fully active and live." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "JFT STORES — MARKETPLACE — Many stores, one cart | Highly Recommended" },
      { name: "twitter:description", content: "Join the active community at JFT STORES — MARKETPLACE. Shop from verified independent stores and check out in one cart." },
    ],
    links: [{ rel: "canonical", href: `${origin}/` }],
  };
  },
  component: HomePage,
});

const CATEGORY_STYLE: Record<string, { icon: LucideIcon; bg: string; fg: string }> = {
  "Fashion & Apparel": { icon: Shirt, bg: "oklch(0.93 0.05 150)", fg: "var(--brand-green)" },
  "Beauty & Skincare": { icon: Sparkles, bg: "oklch(0.93 0.05 20)", fg: "oklch(0.62 0.16 20)" },
  "Home & Decor": { icon: Sofa, bg: "oklch(0.94 0.05 85)", fg: "oklch(0.55 0.10 70)" },
  "Food & Drink": { icon: ShoppingBasket, bg: "oklch(0.93 0.06 55)", fg: "var(--brand-orange)" },
  "Art & Crafts": { icon: Palette, bg: "oklch(0.92 0.05 300)", fg: "oklch(0.55 0.14 300)" },
  Jewelry: { icon: Gem, bg: "oklch(0.94 0.05 95)", fg: "oklch(0.58 0.12 85)" },
  "Kids & Baby": { icon: Baby, bg: "oklch(0.93 0.04 230)", fg: "oklch(0.55 0.12 240)" },
  Electronics: { icon: Smartphone, bg: "oklch(0.93 0.05 45)", fg: "var(--brand-orange)" },
  Tech: { icon: Laptop, bg: "oklch(0.92 0.04 200)", fg: "oklch(0.50 0.10 210)" },
  Wellness: { icon: HeartPulse, bg: "oklch(0.93 0.05 160)", fg: "var(--brand-green)" },
  Other: { icon: LayoutGrid, bg: "oklch(0.93 0.03 85)", fg: "oklch(0.45 0.05 85)" },
};

function HomePage() {
  const { data: featured } = useQuery({
    queryKey: ["sellers", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sellers")
        .select("id, slug, business_name, description, logo_url, banner_url, category, is_featured")
        .eq("status", "approved")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: freshPicks } = useQuery({
    queryKey: ["products", "fresh-picks"],
    queryFn: async () => {
      const { data: products, error } = await supabase
        .from("products")
        .select("id, name, price, images, seller_id")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      const rows = products ?? [];
      const sellerIds = [...new Set(rows.map((p) => p.seller_id).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from("sellers").select("id, business_name, slug").in("id", sellerIds)
        : { data: [] as { id: string; business_name: string; slug: string }[] };
      const byId = new Map((sellers ?? []).map((s) => [s.id, s]));
      return rows.map((p) => ({ ...p, seller: byId.get(p.seller_id) ?? null }));
    },
  });

  return (
    <PageShell>
      <ShopperOnboarding />

      {/* Trust row */}
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 pt-4 text-xs font-medium text-muted-foreground sm:gap-10 sm:px-6 sm:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Truck className="h-4 w-4 text-[var(--brand-green)]" /> Fast delivery
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[var(--brand-green)]" /> Secure payments
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Leaf className="h-4 w-4 text-[var(--brand-green)]" /> Shop small
        </span>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] shadow-sm">
          <img
            src="/hero.jpg"
            alt="A happy shopper with green and orange shopping bags at a warm market"
            className="absolute inset-0 h-full w-full object-cover object-[78%_18%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.98_0.02_85)] via-[oklch(0.98_0.02_85/0.92)] to-[oklch(0.98_0.02_85/0.25)] sm:via-[oklch(0.98_0.02_85/0.60)] sm:to-transparent" />
          <div className="relative max-w-xl px-6 py-12 sm:px-10 sm:py-16">
            <p className="text-xs font-bold tracking-[0.22em] text-[var(--brand-orange)]">
              WARM DEALS, EVERY DAY
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-[1.08] text-balance text-[var(--brand-green-deep)] sm:text-5xl">
              Shop from your{" "}
              <em className="text-[var(--brand-orange)]">favourite</em> stores.
            </h1>
            <p className="mt-4 max-w-md text-base text-foreground/75 sm:text-lg">
              Groceries, fashion, tech &amp; more — all in one cart. Many stores,
              one cart. Shop small. Live warm.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="rounded-full bg-[var(--brand-green)] px-7 font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]"
              >
                <Link to="/stores">
                  Shop Now <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-[var(--brand-green)]/30 bg-white/70 font-semibold text-[var(--brand-green-deep)] backdrop-blur hover:bg-white"
              >
                <Link to="/sell">Open your free shop</Link>
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <ShopperOnboardingTrigger />
              <SellerOnboardingTrigger />
            </div>
          </div>
          <span className="absolute right-4 top-4 hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[var(--brand-green-deep)] shadow-sm backdrop-blur sm:inline-flex">
            <Heart className="h-3.5 w-3.5 text-[var(--brand-orange)]" />
            Independent local stores
          </span>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-serif text-2xl text-[var(--brand-green-deep)] sm:text-3xl">
            Shop by category
          </h2>
          <Link
            to="/stores"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-orange)] hover:underline"
          >
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {STORE_CATEGORIES.map((c) => {
            const style = CATEGORY_STYLE[c] ?? CATEGORY_STYLE.Other;
            const Icon = style.icon;
            return (
              <Link
                key={c}
                to="/stores"
                search={{ q: undefined, category: c }}
                className="group flex w-[76px] shrink-0 flex-col items-center gap-2 text-center"
              >
                <span
                  className="grid h-[68px] w-[68px] place-items-center rounded-full transition group-hover:scale-105 group-hover:shadow-md"
                  style={{ background: style.bg }}
                >
                  <Icon className="h-7 w-7" style={{ color: style.fg }} strokeWidth={1.7} />
                </span>
                <span className="text-xs font-medium leading-tight text-foreground/85">
                  {c}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Fresh picks */}
      {freshPicks && freshPicks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="font-serif text-2xl text-[var(--brand-green-deep)] sm:text-3xl">
              Fresh from independent shops
            </h2>
            <Link
              to="/stores"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-orange)] hover:underline"
            >
              See all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {freshPicks.map((p) => (
              <div
                key={p.id}
                className="group overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <Link
                  to="/product/$id"
                  params={{ id: p.id }}
                  className="relative block aspect-[4/3] bg-[oklch(0.95_0.02_85)]"
                >
                  {p.images?.[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="grid h-full place-items-center font-serif text-3xl text-[var(--brand-green)]/40">
                      {p.name?.[0] ?? "•"}
                    </span>
                  )}
                </Link>
                <div className="p-3.5">
                  <Link
                    to="/product/$id"
                    params={{ id: p.id }}
                    className="line-clamp-1 text-sm font-semibold hover:underline"
                  >
                    {p.name}
                  </Link>
                  {p.seller && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />
                      {p.seller.business_name}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-base font-bold text-[var(--brand-green-deep)]">
                      ₦{Number(p.price).toLocaleString()}
                    </span>
                    <Link
                      to="/product/$id"
                      params={{ id: p.id }}
                      aria-label={`View ${p.name}`}
                      className="grid h-8 w-8 place-items-center rounded-full bg-[var(--brand-green)] text-white transition hover:bg-[var(--brand-green-deep)]"
                    >
                      <Plus className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sell with us */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="ankara-pattern overflow-hidden rounded-[2rem] p-8 text-white shadow-md sm:p-12">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full bg-[var(--brand-orange)] px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-white">
              FOR SELLERS &amp; CREATORS
            </span>
            <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
              Open your{" "}
              <em className="text-[var(--brand-orange)]">free shop</em>
            </h2>
            <p className="mt-3 text-sm text-white/85 sm:text-base">
              Already selling on WhatsApp or Instagram? Reach more customers.
              Sell anywhere. Start today — it&apos;s free. We handle the cart and
              checkout, you get the order.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="rounded-full bg-[var(--brand-orange)] px-7 font-semibold text-white shadow-md shadow-orange-950/30 hover:bg-[oklch(0.62_0.19_45)]"
              >
                <Link to="/sell">
                  Open Your Free Shop <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-white/40 bg-transparent font-semibold text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/stores">See live shops</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured stores */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-serif text-2xl text-[var(--brand-green-deep)] sm:text-3xl">
            Featured shops
          </h2>
          <Link
            to="/stores"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-orange)] hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {(!featured || featured.length === 0) ? (
          <EmptyMakersCallout />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((s) => (
              <Link
                key={s.id}
                to="/store/$slug"
                params={{ slug: s.slug }}
                className="group overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  className="relative aspect-[16/9] w-full bg-gradient-to-br from-[var(--brand-green)] to-[var(--brand-green-deep)]"
                  style={
                    s.banner_url
                      ? {
                          backgroundImage: `url(${s.banner_url})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : undefined
                  }
                >
                  <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 bg-gradient-to-t from-black/55 to-transparent p-3.5 pt-10">
                    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white font-serif text-base font-bold text-[var(--brand-green-deep)] shadow">
                      {s.logo_url ? (
                        <img src={s.logo_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        (s.business_name?.[0] ?? "•")
                      )}
                    </span>
                    <span className="min-w-0 text-white">
                      <span className="flex items-center gap-1 truncate text-sm font-bold">
                        {s.business_name}
                        <BadgeCheck className="h-4 w-4 shrink-0 text-sky-300" />
                      </span>
                      {s.category && (
                        <span className="block truncate text-xs text-white/80">{s.category}</span>
                      )}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  {s.description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {s.description}
                    </p>
                  )}
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-green)] px-3.5 py-1.5 text-xs font-semibold text-white transition group-hover:bg-[var(--brand-green-deep)]">
                    Visit Store <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}

function EmptyMakersCallout() {
  return (
    <div className="rounded-3xl border border-border bg-card p-10 text-center shadow-sm">
      <div className="mx-auto w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">● Active & Live — Highly Recommended</div>
      <h3 className="mt-3 font-serif text-xl">Join our active community</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        JFT STORES — MARKETPLACE is fully functional and active. Shop from verified live stores today, or open your own free shop and start selling instantly.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-full bg-[var(--brand-green)] text-white hover:bg-[var(--brand-green-deep)]">
          <Link to="/stores">Shop live stores</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/sell">Open your free shop</Link>
        </Button>
      </div>
    </div>
  );
}
