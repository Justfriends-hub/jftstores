import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { liveShopOrFilter } from "@/lib/subscription";
import { z } from "zod";
import { PageShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { STORE_CATEGORIES, categoryOrFilter } from "@/lib/constants";
import { sanitizeSearchTerm } from "@/lib/search";
import { BadgeCheck, ArrowRight } from "lucide-react";
import { getSeoOrigin } from "@/lib/seo";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
});

export const Route = createFileRoute("/stores")({
  validateSearch: searchSchema,
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "Browse Stores & Negotiate Prices — JFT Stores Nigeria" },
      { name: "description", content: "Browse independent Nigerian stores on JFT Stores, negotiate the price with sellers, then pay protected on the website. Fashion, food, beauty, tech and more — Port Harcourt delivery, one cart." },
      { property: "og:title", content: "Browse Stores & Negotiate Prices — JFT Stores Nigeria" },
      { property: "og:description", content: "First negotiate your price. Then pay protected on JFT Stores — one cart across independent Nigerian stores, Port Harcourt delivery, buyer protection when you pay on the website." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/stores` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Browse Stores & Negotiate Prices — JFT Stores" },
      { name: "twitter:description", content: "First negotiate your price. Then pay protected on JFT Stores — one cart across independent Nigerian stores, Port Harcourt delivery, buyer protection when you pay on the website." },
    ],
    links: [{ rel: "canonical", href: `${origin}/stores` }],
  };
  },
  component: StoresPage,
});

const SHOP_BANDS = [
  "linear-gradient(120deg, var(--brand-green-deep), var(--brand-green))",
  "linear-gradient(120deg, oklch(0.58 0.16 45), var(--brand-orange))",
  "linear-gradient(120deg, oklch(0.35 0.09 160), oklch(0.45 0.11 140))",
  "linear-gradient(120deg, oklch(0.50 0.13 35), oklch(0.62 0.16 45))",
];

function StoresPage() {
  const { q, category } = Route.useSearch();
  const navigate = Route.useNavigate();

  const { data: stores, isLoading } = useQuery({
    queryKey: ["sellers", "approved", category ?? null, q ?? null],
    queryFn: async () => {
      let query = supabase
        .from("sellers")
        .select("id, slug, business_name, description, logo_url, banner_url, category, categories")
        .eq("status", "approved")
        .or(liveShopOrFilter())
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
      if (category) {
        query = query.or(categoryOrFilter(category));
      }
      const term = q ? sanitizeSearchTerm(q) : "";
      if (term) {
          // Also match shops by product name: a search for a product should
        // surface the shop that sells it.
        const { data: productMatches } = await supabase
          .from("products")
        .select("seller_id")
        .ilike("name", `%${term}%`);
      const productSellerIds = [...new Set((productMatches ?? []).map((p) => p.seller_id))];
        const orParts = [`business_name.ilike.%${term}%`, `description.ilike.%${term}%`];
        if (productSellerIds.length > 0) orParts.push(`id.in.(${productSellerIds.join(",")})`);
        query = query.or(orParts.join(","));
            }
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        <h1 className="font-serif text-[26px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">
          Browse <em className="text-[var(--brand-orange)]">stores</em>
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          <span className="mr-1.5 inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700 ring-1 ring-green-200">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
          </span>
          Shop from verified independent sellers. Tap any shop to enter their world.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => navigate({ search: { q, category: undefined } })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !category
                ? "bg-[var(--brand-green)] text-white shadow-md shadow-green-900/20"
                : "border border-border bg-card hover:border-[var(--brand-green)] hover:text-[var(--brand-green-deep)]"
            }`}
          >
            All
          </button>
          {STORE_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => navigate({ search: { q, category: c } })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c
                  ? "bg-[var(--brand-green)] text-white shadow-md shadow-green-900/20"
                  : "border border-border bg-card hover:border-[var(--brand-green)] hover:text-[var(--brand-green-deep)]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 pb-12 sm:px-6 sm:py-10">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-muted/40" />
            ))}
          </div>
        ) : !stores || stores.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-12 text-center shadow-sm">
            <div className="mx-auto w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">● Negotiate • Pay Protected</div>
            <h3 className="mt-3 font-serif text-xl">No shops match yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {q || category ? "Try clearing your filters." : "Negotiate prices with sellers and pay protected on JFT — or open your own shop, first month free."}
            </p>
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
      </section>
    </PageShell>
  );
}
