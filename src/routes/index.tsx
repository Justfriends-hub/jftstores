import { createFileRoute, Link } from "@tanstack/react-router";
import { isShopPublic, liveShopOrFilter } from "@/lib/subscription";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  Leaf,
  Heart,
  Plus,
  ShoppingBag,
  Smartphone,
  ShoppingBasket,
  Sofa,
  HeartHandshake,
  Flame,
  Clock,
  BadgeCheck,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getSeoOrigin } from "@/lib/seo";
import { optimizedImageUrl } from "@/lib/cloudinary";
import { ShopperOnboarding } from "@/components/onboarding/shopper-onboarding";
import { displayPrice } from "@/lib/cashback";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "JFT Stores — Negotiate the Price, Pay Protected | Nigerian Marketplace" },
      { name: "description", content: "Negotiate the price with sellers, then pay protected on JFT Stores. Shop independent Nigerian stores in one cart — Port Harcourt delivery, Paystack checkout and buyer protection on every order paid on JFT." },
      { property: "og:title", content: "JFT Stores — Negotiate the Price, Pay Protected | Nigerian Marketplace" },
      { property: "og:description", content: "First negotiate your price. Then pay protected on JFT Stores — one cart across independent Nigerian stores, Port Harcourt delivery, buyer protection when you pay on the website." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "JFT Stores — Negotiate the Price, Pay Protected | Nigerian Marketplace" },
      { name: "twitter:description", content: "First negotiate your price. Then pay protected on JFT Stores — one cart across independent Nigerian stores, Port Harcourt delivery, buyer protection when you pay on the website." },
    ],
    links: [{ rel: "canonical", href: `${origin}/` }],
  };
  },
  component: HomePage,
});

/* The five homepage categories, exactly as designed.
   Each maps to a real store category used by the stores filter.
   Icons are hand-drawn to match the mockup: crisp, clean, official. */
function CatIcon({ d, color, extra }: { d: string[]; color: string; extra?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" className="h-[30px] w-[30px] sm:h-9 sm:w-9" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d.map((path, i) => (
        <path key={i} d={path} />
      ))}
      {extra}
    </svg>
  );
}

const HOME_CATEGORIES: { label: string; category: string; bg: string; icon: React.ReactNode }[] = [
  {
    label: "Fashion",
    category: "Fashion & Apparel",
    bg: "#e2f2df",
    icon: <CatIcon color="#0b6b34" d={["M10 16 L38 16 L40 42 L8 42 Z", "M17 16 L17 13 a7 7 0 0 1 14 0 L31 16"]} />,
  },
  {
    label: "Phones & Tech",
    category: "Electronics",
    bg: "#fdebd7",
    icon: (
      <CatIcon
        color="#f97316"
        d={["M15 5 L33 5 a3 3 0 0 1 3 3 L36 40 a3 3 0 0 1 -3 3 L15 43 a3 3 0 0 1 -3 -3 L12 8 a3 3 0 0 1 3 -3 Z", "M20 9.5 L28 9.5"]}
        extra={<circle cx="24" cy="38.5" r="1.8" fill="#f97316" stroke="none" />}
      />
    ),
  },
  {
    label: "Groceries",
    category: "Food & Drink",
    bg: "#fde8d8",
    icon: (
      <CatIcon
        color="#0b6b34"
        d={[
          "M6 22 L42 22 L38 42 L10 42 Z",
          "M15 22 L20 10",
          "M33 22 L28 10",
          "M20 10 a5 5 0 0 1 8 0",
          "M16 29 L17 36",
          "M24 29 L24 36",
          "M32 29 L31 36",
        ]}
      />
    ),
  },
  {
    label: "Home & Living",
    category: "Home & Decor",
    bg: "#fbf0cd",
    icon: (
      <CatIcon
        color="#0b6b34"
        d={[
          "M14 26 L14 15 a4 4 0 0 1 4 -4 L30 11 a4 4 0 0 1 4 4 L34 26",
          "M8 26 a4 4 0 0 1 8 0 L16 33 L32 33 L32 26 a4 4 0 0 1 8 0 L40 38 L8 38 Z",
          "M12 38 L12 42",
          "M36 38 L36 42",
        ]}
      />
    ),
  },
  {
    label: "Beauty",
    category: "Beauty & Skincare",
    bg: "#dff3e4",
    icon: (
      <CatIcon
        color="#0b6b34"
        d={[
          "M24 41 C12 32 7 25.5 7 18.5 C7 12.5 11.5 8 17 8 C20.5 8 23 10 24 12.5 C25 10 27.5 8 31 8 C36.5 8 41 12.5 41 18.5 C41 25.5 36 32 24 41 Z",
          "M24 18 L25.8 22.2 L30 24 L25.8 25.8 L24 30 L22.2 25.8 L18 24 L22.2 22.2 Z",
        ]}
      />
    ),
  },
];

const SHOP_BANDS = [
  "linear-gradient(120deg, var(--brand-green-deep), var(--brand-green))",
  "linear-gradient(120deg, oklch(0.58 0.16 45), var(--brand-orange))",
  "linear-gradient(120deg, oklch(0.35 0.09 160), oklch(0.45 0.11 140))",
  "linear-gradient(120deg, oklch(0.50 0.13 35), oklch(0.62 0.16 45))",
];

/** Ankara fabric corner block — filled geometric mosaic, as in the mockup. */
function PatternCorner({ className = "" }: { className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <pattern id={id} width="30" height="30" patternUnits="userSpaceOnUse">
          <rect width="30" height="30" fill="#fdf3e3" />
          <path d="M0 0 L30 0 L15 15 Z" fill="#f97316" />
          <path d="M30 0 L30 30 L15 15 Z" fill="#0b5a2a" />
          <path d="M30 30 L0 30 L15 15 Z" fill="#e8a33d" />
          <path d="M0 30 L0 0 L15 15 Z" fill="#14663a" />
          <path d="M15 8 L22 15 L15 22 L8 15 Z" fill="#fdf3e3" />
          <circle cx="15" cy="15" r="2.6" fill="#c2410c" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d="M0 0 L120 0 L0 120 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="120" height="120" fill={`url(#${id})`} />
        <path d="M120 0 L0 120" stroke="#0b5a2a" strokeWidth="4" />
        <path d="M104 0 L0 104" stroke="#f97316" strokeWidth="3" />
      </g>
    </svg>
  );
}

/** Countdown to midnight — best deals refresh daily. */
function DealsCountdown() {
  const [left, setLeft] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const s = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(s / 3600)).padStart(2, "0");
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      const sec = String(s % 60).padStart(2, "0");
      setLeft(`${h}:${m}:${sec}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (!left) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[oklch(0.94_0.05_55)] px-2.5 py-1 text-[11px] font-semibold text-[oklch(0.55_0.14_45)]">
      <Clock className="h-3.5 w-3.5" /> Ends in {left}
    </span>
  );
}

/** Fair homepage shuffle seed: changes every 4 hours (Africa/Lagos). */
function shuffleBucket() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return `${get("year")}-${get("month")}-${get("day")}-${Math.floor(Number(get("hour")) / 4)}`;
}

function seededShuffle<T>(items: T[], seedText: string): T[] {
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const rand = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
    seed ^= seed >>> 13;
    return (seed >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function HomePage() {
  const { hasStore } = useAuth();
  const [liked, setLiked] = useState<Set<string>>(new Set());

  const { data: featured } = useQuery({
    queryKey: ["sellers", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sellers")
        .select("id, slug, business_name, description, logo_url, banner_url, category, is_featured")
        .eq("status", "approved")
        .or(liveShopOrFilter())
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: deals } = useQuery({
    queryKey: ["products", "best-deals", shuffleBucket()],
    queryFn: async () => {
      type Row = {
        id: string;
        name: string;
        price: number;
        images: string[];
        seller_id: string;
        compare_at_price?: number | null;
      };
      // Fetch a wider pool, then keep only products buyers can actually
      // open: seller admin-approved + inside trial/paid period (the same
      // gate /product/$id and /store/$slug enforce). Pending sellers'
      // products must never list here — they 404 on click.
      let rows: Row[] = [];
      const withCompare = await supabase
        .from("products")
        .select("id, name, price, compare_at_price, images, seller_id")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(200);
      if (!withCompare.error && withCompare.data) {
        rows = withCompare.data as Row[];
      } else {
        const plain = await supabase
          .from("products")
          .select("id, name, price, images, seller_id")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(200);
        if (plain.error) throw plain.error;
        rows = (plain.data ?? []) as Row[];
      }
      const sellerIds = [...new Set(rows.map((p) => p.seller_id).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from("sellers").select("id, business_name, slug, status, trial_ends_at, subscription_period_end").in("id", sellerIds)
        : { data: [] as { id: string; business_name: string; slug: string; status: string | null; trial_ends_at: string | null; subscription_period_end: string | null }[] };
      const byId = new Map((sellers ?? []).map((s) => [s.id, s]));
      const bucket = shuffleBucket();
      const publicRows = rows.filter((p) => isShopPublic(byId.get(p.seller_id)));
      const bySeller = new Map<string, Row[]>();
      for (const p of publicRows) {
        const list = bySeller.get(p.seller_id) ?? [];
        list.push(p);
        bySeller.set(p.seller_id, list);
      }
      const sellerQueues = seededShuffle([...bySeller.entries()], `${bucket}:sellers`).map(
        ([sellerId, list]) => seededShuffle(list, `${bucket}:${sellerId}`),
      );
      const picked: Row[] = [];
      while (picked.length < 8 && sellerQueues.some((q) => q.length)) {
        for (const q of sellerQueues) {
          const next = q.shift();
          if (next) picked.push(next);
          if (picked.length >= 8) break;
        }
      }
      return picked.map((p) => ({ ...p, seller: byId.get(p.seller_id) ?? null }));
    },
  });

  const fromPrice = deals?.length
    ? Math.min(...deals.map((p) => displayPrice(Number(p.price))))
    : null;

  const toggleLike = (id: string) =>
    setLiked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <PageShell>
      <ShopperOnboarding />

      {/* Trust row */}
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 pt-0.5 text-[10px] font-medium whitespace-nowrap text-muted-foreground sm:gap-10 sm:px-6 sm:pt-3 sm:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Truck className="h-3.5 w-3.5 text-[var(--brand-green)] sm:h-4 sm:w-4" /> Delivery in Port Harcourt
        </span>
        <span aria-hidden="true" className="h-3.5 w-px bg-border" />
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-green)] sm:h-4 sm:w-4" /> Secure payments
        </span>
        <span aria-hidden="true" className="h-3.5 w-px bg-border" />
        <span className="inline-flex items-center gap-1.5">
          <Leaf className="h-3.5 w-3.5 text-[var(--brand-green)] sm:h-4 sm:w-4" /> Shop small
        </span>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-1.5 sm:px-6 sm:pt-4">
        <div className="relative overflow-hidden rounded-[2rem] shadow-sm">
          <img
            src="/hero.jpg"
            alt="A happy shopper with green and orange JFT shopping bags at a warm market"
            className="absolute inset-0 h-full w-full object-cover object-[82%_32%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.98_0.02_85/0.88)] via-[oklch(0.98_0.02_85/0.45)] to-transparent sm:from-[oklch(0.98_0.02_85/0.75)] sm:via-[oklch(0.98_0.02_85/0.25)]" />
          <PatternCorner className="absolute left-0 top-0 h-16 w-16 sm:h-24 sm:w-24" />
          <PatternCorner className="absolute bottom-0 left-0 h-14 w-14 -scale-y-100 sm:h-24 sm:w-24" />
          <svg viewBox="0 0 220 36" className="absolute bottom-0 left-24 hidden h-5 w-36 opacity-90 sm:left-24 sm:block sm:h-10 sm:w-64" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, i) => (
              <g key={i}>
                <path d={`M${i * 22} 36 L${i * 22 + 11} 8 L${i * 22 + 22} 36 Z`} fill={i % 3 === 0 ? "#f97316" : i % 3 === 1 ? "#0b5a2a" : "#e8a33d"} />
                <path d={`M${i * 22 + 5} 36 L${i * 22 + 11} 20 L${i * 22 + 17} 36 Z`} fill="#fdf3e3" />
              </g>
            ))}
          </svg>
          <div className="relative flex min-h-[150px] max-w-xl flex-col justify-center py-2 pl-[52px] pr-4 sm:min-h-0 sm:px-10 sm:py-16">
            <p className="text-[9.5px] font-bold tracking-[0.14em] text-[var(--brand-orange)] sm:text-xs">
              NEGOTIATE PRICE • PAY PROTECTED
            </p>
            <h1 className="mt-1.5 max-w-[195px] font-serif text-[23px] leading-[1.02] text-balance text-[var(--brand-green-deep)] sm:mt-3 sm:max-w-none sm:text-5xl">
              Shop from your{" "}
              <em className="text-[var(--brand-orange)]">favourite</em> stores.
            </h1>
            <p className="mt-1 max-w-[182px] text-[11px] leading-snug text-foreground/80 sm:mt-4 sm:whitespace-normal sm:text-lg">
              Make an offer, agree your price — then pay protected on JFT. Many stores, one cart.
            </p>
            <div className="mt-2 sm:mt-7">
              <Button
                asChild
                size="lg"
                className="h-[30px] rounded-full bg-[var(--brand-green)] px-4 text-[13px] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)] sm:h-11 sm:px-7 sm:text-base"
              >
                <Link to="/stores">
                  Shop Now <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            {fromPrice !== null && (
              <p className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-foreground/80 sm:mt-4 sm:text-sm">
                <span className="h-2 w-2 rounded-full bg-[var(--brand-green)]" />
                From ₦{fromPrice.toLocaleString()}
              </p>
            )}
          </div>
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[var(--brand-green-deep)] shadow-sm backdrop-blur sm:right-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
            <Heart className="h-3.5 w-3.5 text-[var(--brand-green)]" />
            Trusted local stores
          </span>
          <span className="absolute bottom-4 right-5 flex items-center gap-1.5" aria-hidden="true">
            <span className="h-1.5 w-5 rounded-full bg-[var(--brand-orange)]" />
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
          </span>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pb-1 pt-2 sm:px-6 sm:py-10">
        <div className="mb-1.5 flex items-end justify-between gap-4 sm:mb-6">
          <h2 className="font-serif text-[19px] leading-none text-[var(--brand-green-deep)] sm:text-3xl">
            Shop by category
          </h2>
          <Link
            to="/stores"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-orange)] hover:underline"
          >
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex justify-between gap-2 sm:justify-start sm:gap-8">
          {HOME_CATEGORIES.map((c) => {
            return (
              <Link
                key={c.label}
                to="/stores"
                search={{ q: undefined, category: c.category }}
                className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center sm:w-[84px] sm:gap-2"
              >
                <span
                  className="grid h-[54px] w-[54px] place-items-center rounded-full transition group-hover:scale-105 group-hover:shadow-md sm:h-[76px] sm:w-[76px]"
                  style={{ background: c.bg }}
                >
                  {c.icon}
                </span>
                <span className="whitespace-nowrap text-[10px] font-medium whitespace-nowrap leading-tight text-foreground/85 sm:text-xs">
                  {c.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Best deals */}
      {deals && deals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-1.5 sm:px-6 sm:pb-10">
          <div className="mb-2 flex items-end justify-between gap-4 sm:mb-6">
            <h2 className="flex items-center gap-1.5 font-serif text-[19px] leading-none text-[var(--brand-green-deep)] sm:text-3xl">
              Best deals <Flame className="h-6 w-6 text-[var(--brand-orange)]" />
            </h2>
            <DealsCountdown />
          </div>
          <div className="grid grid-cols-3 gap-2 pb-1 sm:gap-3 lg:grid-cols-4">
            {deals.map((p, i) => {
              const shownPrice = displayPrice(Number(p.price));
              const oldPrice =
                p.compare_at_price && Number(p.compare_at_price) > Number(p.price)
                  ? displayPrice(Number(p.compare_at_price))
                  : null;
              const discount = oldPrice
                ? Math.round(((oldPrice - shownPrice) / oldPrice) * 100)
                : null;
              const isLiked = liked.has(p.id);
              return (
                <div
                  key={p.id}
                  className={`${i >= 3 ? "hidden sm:block " : ""}overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-3xl`}
                >
                  <div className="relative h-[34px] bg-[oklch(0.95_0.02_85)] sm:aspect-[4/3] sm:h-auto">
                    <Link to="/product/$id" params={{ id: p.id }} className="block h-full">
                      {p.images?.[0] ? (
                        <img
                          src={optimizedImageUrl(p.images[0], 600)}
                          alt={p.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="grid h-full place-items-center font-serif text-3xl text-[var(--brand-green)]/40">
                          {p.name?.[0] ?? "•"}
                        </span>
                      )}
                    </Link>
                    {discount !== null && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-[var(--brand-orange)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        -{discount}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleLike(p.id)}
                      aria-label={isLiked ? `Unlike ${p.name}` : `Like ${p.name}`}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isLiked
                            ? "fill-[var(--brand-orange)] text-[var(--brand-orange)]"
                            : "text-[var(--brand-green)]"
                        }`}
                      />
                    </button>
                  </div>
                  <div className="p-1.5 pt-1 sm:p-3.5">
                    <Link
                      to="/product/$id"
                      params={{ id: p.id }}
                      className="block whitespace-nowrap text-[10px] font-semibold leading-tight tracking-[-0.03em] hover:underline sm:text-sm sm:tracking-normal"
                    >
                      {p.name}
                    </Link>
                    {p.seller && (
                      <p className="flex items-center gap-1 truncate text-[10px] leading-tight text-muted-foreground sm:text-xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />
                        {p.seller.business_name}
                      </p>
                    )}
                    <div className="mt-0.5 flex items-end justify-between gap-1">
                      <span className="flex items-baseline gap-1.5 leading-tight">
                        <span className="text-[12px] font-bold text-[var(--brand-green-deep)] sm:text-base">
                          ₦{shownPrice.toLocaleString()}
                        </span>
                        {oldPrice !== null && (
                          <span className="text-[9px] text-muted-foreground line-through sm:text-xs">
                            ₦{oldPrice.toLocaleString()}
                          </span>
                        )}
                      </span>
                      <Link
                        to="/product/$id"
                        params={{ id: p.id }}
                        aria-label={`View ${p.name}`}
                        className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-[var(--brand-green)] text-white transition hover:bg-[var(--brand-green-deep)] sm:h-9 sm:w-9"
                      >
                        <Plus className="h-4.5 w-4.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sell with us */}
      <section className="mx-auto max-w-7xl px-4 pb-1 sm:px-6 sm:pb-10">
        <div className="ankara-pattern overflow-hidden rounded-[1.4rem] p-2 text-white shadow-md sm:p-12">
          <div className="grid grid-cols-[1.02fr_1fr] items-center gap-2.5 sm:gap-8">
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-[var(--brand-orange)] px-2 py-0.5 text-[8.5px] font-bold tracking-[0.08em] text-white sm:px-3 sm:py-1 sm:text-[11px]">
                FOR SELLERS &amp; CREATORS
              </span>
              <h2 className="mt-1 whitespace-nowrap font-serif text-[15px] leading-tight sm:mt-4 sm:whitespace-normal sm:text-4xl">
                {hasStore ? <>Your <em className="text-[var(--brand-orange)]">store</em></> : <>Open your{" "}<em className="text-[var(--brand-orange)]">free shop</em></>}
              </h2>
              <p className="mt-0.5 text-[9.5px] leading-tight text-white/90 sm:mt-3 sm:text-base">
                {hasStore ? "Add products, check orders and grow your store." : "Reach more customers. Sell anywhere. Start today — it's free."}
              </p>
              <div className="mt-2 sm:mt-6">
                <Button
                  asChild
                  size="lg"
                  className="h-7 rounded-full bg-[var(--brand-orange)] px-3 text-[11px] font-semibold text-white shadow-md shadow-orange-950/30 hover:bg-[oklch(0.62_0.19_45)] sm:h-11 sm:px-7 sm:text-base"
                >
                  {hasStore ? (
                    <Link to="/dashboard">
                      My store <span className="ml-2 grid h-5 w-5 place-items-center rounded-full bg-white text-[var(--brand-orange)]"><ArrowRight className="h-3.5 w-3.5" /></span>
                    </Link>
                  ) : (
                    <Link to="/sell">
                      Open Your Free Shop <span className="ml-2 grid h-5 w-5 place-items-center rounded-full bg-white text-[var(--brand-orange)]"><ArrowRight className="h-3.5 w-3.5" /></span>
                    </Link>
                  )}
                </Button>
              </div>
            </div>
            <div className="relative w-full min-w-0 rounded-2xl bg-white p-2 text-foreground shadow-xl sm:max-w-sm sm:justify-self-end sm:p-4">
              <div className="flex items-start gap-2 sm:gap-3">
                <img
                  src="/seller-couple.jpg"
                  alt="Happy JFT sellers at their market stall"
                  className="h-8 w-8 shrink-0 rounded-lg object-cover sm:h-20 sm:w-20 sm:rounded-2xl"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold sm:text-sm">Your Store</p>
                  <svg viewBox="0 0 160 44" className="mt-0.5 h-3 w-full sm:h-10" aria-hidden="true">
                    <polyline
                      points="2,38 34,30 62,34 92,20 122,14 152,4"
                      fill="none"
                      stroke="var(--brand-orange)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M140 2 L154 2 L154 16" fill="none" stroke="var(--brand-orange)" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between rounded-xl bg-[oklch(0.96_0.03_150)] px-2 py-0.5 sm:mt-3 sm:px-3.5 sm:py-2.5">
                <span className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4.5 w-4.5 text-[var(--brand-green)]" />
                  <span>
                    <span className="block text-[11px] font-medium text-muted-foreground">New order!</span>
                    <span className="font-bold text-[var(--brand-green-deep)]">₦12,500</span>
                  </span>
                </span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--brand-green)] text-white sm:h-9 sm:w-9">
                  <ShoppingBag className="h-4.5 w-4.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured shops */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14">
        <div className="mb-1.5 flex items-end justify-between gap-4 sm:mb-6">
          <h2 className="font-serif text-[19px] leading-none text-[var(--brand-green-deep)] sm:text-3xl">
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
          <div className="grid grid-cols-2 gap-2.5 pb-1 sm:gap-4 lg:grid-cols-3">
            {featured.map((s, i) => (
              <Link
                key={s.id}
                to="/store/$slug"
                params={{ slug: s.slug }}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-3xl"
              >
                <div
                  className="flex items-center gap-1.5 px-2 py-1.5 text-white sm:px-4 sm:py-3.5"
                  style={{ background: SHOP_BANDS[i % SHOP_BANDS.length] }}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/15 font-serif text-sm font-bold ring-1 ring-white/40 sm:h-11 sm:w-11 sm:text-lg">
                    {s.logo_url ? (
                      <img src={optimizedImageUrl(s.logo_url, 200)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      (s.business_name?.[0] ?? "•")
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 whitespace-nowrap text-[11px] font-bold tracking-[-0.02em] sm:text-[15px]">
                      {s.business_name}
                      <BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" />
                    </span>
                    {s.category && (
                      <span className="block whitespace-nowrap text-[9px] tracking-[-0.02em] text-white/85 sm:text-xs">{s.category}</span>
                    )}
                  </span>
                </div>
                <div
                  className="relative h-[72px] w-full bg-gradient-to-br from-[oklch(0.94_0.04_150)] to-[oklch(0.94_0.05_55)] sm:aspect-[16/8] sm:h-auto"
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
                    <p className="absolute inset-0 line-clamp-3 p-4 text-sm leading-relaxed text-foreground/70">
                      {s.description}
                    </p>
                  )}
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-[var(--brand-green)] px-2.5 py-1 text-[10.5px] font-semibold text-white shadow transition group-hover:bg-[var(--brand-green-deep)] sm:bottom-3 sm:left-3 sm:px-3.5 sm:py-1.5 sm:text-xs">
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
  const { hasStore } = useAuth();
  return (
    <div className="rounded-3xl border border-border bg-card p-10 text-center shadow-sm">
      <div className="mx-auto w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">● Negotiate • Pay Protected</div>
      <h3 className="mt-3 font-serif text-xl">Negotiate. Pay protected.</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        {hasStore ? "Make sellers an offer, agree your price, and pay protected through the website — or manage your own store." : "Make sellers an offer, agree your price, and pay protected through the website — or open your own shop, first month free."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-full bg-[var(--brand-green)] text-white hover:bg-[var(--brand-green-deep)]">
          <Link to="/stores">Shop live stores</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          {hasStore ? <Link to="/dashboard">My store</Link> : <Link to="/sell">Open your shop — first month free</Link>}
        </Button>
      </div>
    </div>
  );
}
