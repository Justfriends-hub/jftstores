import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { liveShopOrFilter } from "@/lib/subscription";
import { useQuery } from "@tanstack/react-query";
import { PageShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { STORE_CATEGORIES, categoryOrFilter } from "@/lib/constants";
import { BadgeCheck, ArrowRight } from "lucide-react";

const SLUG_MAP: Record<string, string> = {
  "phones-accessories": "Phones & Accessories",
  "fashion-apparel": "Fashion & Apparel",
  "beauty-skincare": "Beauty & Skincare",
  "home-decor": "Home & Decor",
  "food-drink": "Food & Drink",
  "art-crafts": "Art & Crafts",
  "jewelry": "Jewelry",
  "kids-baby": "Kids & Baby",
  "wellness": "Wellness",
  "electronics": "Electronics",
  "other": "Other",
  "tech": "Tech",
};

export const Route = createFileRoute("/category/$slug")({
  loader: ({ params }) => {
    const cat = SLUG_MAP[params.slug];
    if (!cat) throw notFound();
    return { category: cat, slug: params.slug };
  },
  head: ({ loaderData, params }) => {
    const cat = (loaderData as any)?.category ?? SLUG_MAP[params.slug] ?? "Category";
    const origin = typeof window !== "undefined" && window.location?.origin ? window.location.origin.replace(/\/$/, "") : "https://jftstores.shop";
    const url = `${origin}/category/${params.slug}`;
    const title = `${cat} in Nigeria — Negotiate Prices, Pay Protected | JFT Stores`;
    const desc = `Shop ${cat} from independent Nigerian sellers on JFT Stores. Negotiate the price, then pay protected on the website — one cart, Paystack checkout, buyer protection, Port Harcourt delivery.`;
    const itemListLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description: desc,
      url,
      isPartOf: { "@type": "WebSite", name: "JFT STORES — MARKETPLACE", url: origin },
    };
    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin },
        { "@type": "ListItem", position: 2, name: "Stores", item: `${origin}/stores` },
        { "@type": "ListItem", position: 3, name: cat, item: url },
      ],
    };
    return {
      meta: [
        { title: title.slice(0, 68) },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(itemListLd) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbLd) },
      ],
    };
  },
  component: CategoryPage,
  notFoundComponent: () => (
    <PageShell>
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl text-[var(--brand-green-deep)]">Category <em className="text-[var(--brand-orange)]">not found</em></h1>
        <Link to="/stores" className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-green)] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-green-900/20">Browse all stores <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </PageShell>
  ),
});

const SHOP_BANDS = [
  "linear-gradient(120deg, var(--brand-green-deep), var(--brand-green))",
  "linear-gradient(120deg, oklch(0.58 0.16 45), var(--brand-orange))",
  "linear-gradient(120deg, oklch(0.35 0.09 160), oklch(0.45 0.11 140))",
  "linear-gradient(120deg, oklch(0.50 0.13 35), oklch(0.62 0.16 45))",
];

function CategoryPage() {
  const { category, slug } = Route.useLoaderData();
  const { data: stores, isLoading } = useQuery({
    queryKey: ["category", category],
    queryFn: async () => {
      const { data, error } = await supabase.from("sellers").select("id, slug, business_name, description, logo_url, banner_url, category, categories").eq("status", "approved").or(liveShopOrFilter()).or(categoryOrFilter(category)).order("is_featured", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
        <header className="ankara-pattern overflow-hidden rounded-[2rem] px-6 py-5 text-white shadow-md sm:p-6">
          <nav className="text-xs text-white/70"><Link to="/" className="hover:text-white">Home</Link> / <Link to="/stores" className="hover:text-white">Stores</Link> / {category}</nav>
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-green-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
          </span>
          <h1 className="mt-2.5 font-serif text-3xl leading-tight sm:text-4xl">
            {category} <em className="text-[var(--brand-orange)]">stores</em> in Nigeria
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/85">
            Shop verified {category.toLowerCase()} sellers in Nigeria, message on WhatsApp, and check out in one cart — delivered across Lagos, Abuja, Port Harcourt and nationwide.
          </p>
        </header>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-6 pb-12 sm:px-6 sm:py-8">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-muted/40" />
            ))}
          </div>
        ) : !stores || stores.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-10 text-center shadow-sm sm:p-12">
            <div className="mx-auto w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">● Negotiate • Pay Protected</div>
            <h3 className="mt-3 font-serif text-xl text-[var(--brand-green-deep)]">No {category} shops <em className="text-[var(--brand-orange)]">yet</em></h3>
            <p className="mt-2 text-sm text-muted-foreground">Be first to open a {category.toLowerCase()} store — it’s free.</p>
            <Link to="/sell" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-orange)] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-950/30">Open your free shop <ArrowRight className="h-4 w-4" /></Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {stores.map((s, i) => (
              <Link
                key={s.id}
                to="/store/$slug"
                params={{ slug: s.slug }}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-3xl"
              >
                <div
                  className="flex items-center gap-2.5 px-3 py-2.5 text-white sm:px-4 sm:py-3.5"
                  style={{ background: SHOP_BANDS[i % SHOP_BANDS.length] }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/15 font-serif text-base font-bold ring-1 ring-white/40 sm:h-11 sm:w-11 sm:text-lg">
                    {s.logo_url ? (
                      <img src={s.logo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      (s.business_name?.[0] ?? "•")
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 truncate text-xs font-bold sm:text-[15px]">
                      {s.business_name}
                      <BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" />
                    </span>
                    {(s.categories?.length || s.category) && (
                      <span className="block truncate text-[10px] text-white/85 sm:text-xs">{s.categories?.length ? s.categories.join(" · ") : s.category}</span>
                    )}
                  </span>
                </div>
                <div
                  className="relative h-[96px] w-full bg-gradient-to-br from-[oklch(0.94_0.04_150)] to-[oklch(0.94_0.05_55)] sm:aspect-[16/8] sm:h-auto"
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
                  {!s.banner_url && s.description && (
                    <p className="absolute inset-0 line-clamp-3 p-3 text-xs leading-relaxed text-foreground/70 sm:p-4 sm:text-sm">
                      {s.description}
                    </p>
                  )}
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--brand-green)] px-3 py-1 text-[11px] font-semibold text-white shadow transition group-hover:bg-[var(--brand-green-deep)] sm:bottom-3 sm:left-3 sm:px-3.5 sm:py-1.5 sm:text-xs">
                    Visit Store <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        <p className="mt-8 text-xs text-muted-foreground">More: <Link to="/stores" className="font-semibold text-[var(--brand-orange)] hover:underline">All stores</Link> • <Link to="/" className="font-semibold text-[var(--brand-orange)] hover:underline">Marketplace home</Link></p>
      </section>
    </PageShell>
  );
}
