import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { isShopFrozen } from "@/lib/subscription";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShoppingBag, MessageCircle, Store, ShieldCheck, Truck, RotateCcw, Star } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { optimizedImageUrl } from "@/lib/cloudinary";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { PriceDropWatch } from "@/components/price-drop-watch";
import { toast } from "sonner";
import { creditEarnedForBase, displayPrice } from "@/lib/cashback";
import { trackProductView } from "@/lib/recently-viewed";

// Single product page — this is the #1 SEO surface for marketplace
// Each product gets its own crawlable URL, Product + Merchant structured data, breadcrumbs, internal links

type Product = {
  id: string; name: string; description: string | null; price: number; images: string[]; stock: number; category: string | null; seller_id: string;
};

type Seller = {
  id: string; slug: string; business_name: string; description: string | null; logo_url: string | null; category: string | null;
};

export const Route = createFileRoute("/product/$id")({
  loader: async ({ params }) => {
    const { data: product, error } = await supabase
      .from("products")
      .select("id, name, description, price, images, stock, category, seller_id")
      .eq("id", params.id)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!product) throw notFound();
    // must be from approved seller, else 404 (don't index pending sellers)
    const { data: seller } = await supabase.from("sellers").select("id, slug, business_name, description, logo_url, category, status, trial_ends_at, subscription_period_end").eq("id", product.seller_id).maybeSingle();
    if (!seller || (seller as any).status !== "approved" || isShopFrozen(seller as never)) throw notFound();

    // related products (same category or same seller)
    const { data: related } = await supabase.from("products").select("id, name, price, images, category").eq("is_active", true).eq("seller_id", product.seller_id).neq("id", product.id).limit(4);

    return { product: product as Product, seller: seller as unknown as Seller, related: (related ?? []) as Partial<Product>[] };
  },
  head: ({ params, loaderData }) => {
    const origin = typeof window !== "undefined" && window.location?.origin ? window.location.origin.replace(/\/$/, "") : "https://jftstores.shop";
    const p = loaderData?.product;
    const s = loaderData?.seller;
    if (!p || !s) return { meta: [{ title: "Product — JFT STORES — MARKETPLACE" }] };
    const url = `${origin}/product/${params.id}`;
    const title = `${p.name} — ₦${displayPrice(Number(p.price)).toLocaleString()} | ${s.business_name} | JFT STORES — MARKETPLACE`;
    const desc = p.description ? `${p.description.slice(0, 110)} Negotiate the price — pay protected on JFT Stores.` : `Buy ${p.name} from ${s.business_name} on JFT Stores. Negotiate the price, then pay protected on the website — Paystack checkout, buyer protection, Port Harcourt delivery.`;
    const image = p.images?.[0] ?? s.logo_url ?? `${origin}/icon-512.png`;
    const availability = p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";

    // Product + MerchantListing + Breadcrumb
    const productLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: p.description ?? `Buy ${p.name} from ${s.business_name} — negotiate the price and pay protected on JFT Stores`,
      image: p.images?.length ? p.images : [image],
      sku: p.id,
      category: p.category ?? s.category ?? undefined,
      brand: { "@type": "Brand", name: s.business_name },
      seller: { "@type": "Organization", name: s.business_name, url: `${origin}/store/${s.slug}` },
      offers: {
        "@type": "Offer",
        url,
        price: displayPrice(Number(p.price)),
        priceCurrency: "NGN",
        availability,
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: s.business_name },
        shippingDetails: { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "NGN" }, deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" }, transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 5, unitCode: "DAY" } } },
      },
    };
    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin },
        { "@type": "ListItem", position: 2, name: "Stores", item: `${origin}/stores` },
        ...(p.category ? [{ "@type": "ListItem", position: 3, name: p.category, item: `${origin}/stores?category=${encodeURIComponent(p.category)}` }] : []),
        { "@type": "ListItem", position: p.category ? 4 : 3, name: s.business_name, item: `${origin}/store/${s.slug}` },
        { "@type": "ListItem", position: p.category ? 5 : 4, name: p.name, item: url },
      ],
    };
    return {
      meta: [
        { title: title.slice(0, 68) },
        { name: "description", content: desc.slice(0, 160) },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        { name: "twitter:image", content: image },
        { property: "product:price:amount", content: String(displayPrice(Number(p.price))) },
        { property: "product:price:currency", content: "NGN" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(productLd) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbLd) },
      ],
    };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <PageShell>
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <meta name="robots" content="noindex, nofollow" />
        <h1 className="font-serif text-3xl">Product not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">It may have been removed, sold out, or the seller is still pending approval.</p>
        <Button asChild className="mt-6 rounded-full"><Link to="/stores">Browse products</Link></Button>
      </div>
    </PageShell>
  ),
});

function ProductPage() {
  const { product, seller, related } = Route.useLoaderData();
  useEffect(() => { trackProductView(product.id); }, [product.id]);
  const { user } = useAuth();
  const { add, items } = useCart();
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [locLagos, setLocLagos] = useState("Port Harcourt");
  const [locArea, setLocArea] = useState("ALL PORT HARCOURT");
  const [wish, setWish] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://jftstores.shop";
    // WhatsApp numbers are not readable by anonymous visitors (anti-scraping);
  // fetch them only for signed-in users.
  const { data: whatsapp } = useQuery({
    queryKey: ["seller-contact", seller.id, user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
      .from("sellers")
      .select("whatsapp_number")
      .eq("id", seller.id)
      .maybeSingle();
  return data?.whatsapp_number ?? null;
    },
  });
  const inCart = items.find((i) => i.productId === product.id);

  // JUMIA-style pricing: mock strikethrough + flash timer
  const shownPrice = displayPrice(Number(product.price));
  const oldPrice = Math.round(shownPrice * 1.9);
  const discount = Math.round(((oldPrice - shownPrice) / oldPrice) * 100);
  const stockTotal = Math.max(product.stock + 12, 20);
  const stockPct = Math.round((product.stock / stockTotal) * 100);
  const [timeLeft, setTimeLeft] = useState({ h: 6, m: 2, s: 59 });
  // countdown
  useState(() => {
    const id = setInterval(() => {
      setTimeLeft((t) => {
        let { h, m, s } = t;
        if (s > 0) s--;
        else if (m > 0) { m--; s = 59; }
        else if (h > 0) { h--; m = 59; s = 59; }
        else { clearInterval(id); return t; }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(id);
  });

  const onAdd = () => {
    add({ productId: product.id, sellerId: seller.id, sellerSlug: seller.slug, sellerName: seller.business_name, sellerWhatsApp: whatsapp, productName: product.name, price: shownPrice, image: product.images?.[0] ?? null }, qty);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[var(--brand-green-deep)] hover:underline">Home</Link> <span>&gt;</span>
          <span>{product.category ?? "Category"}</span> <span>&gt;</span>
          <Link to="/store/$slug" params={{ slug: seller.slug }} className="hover:text-[var(--brand-green-deep)] hover:underline">{seller.business_name}</Link> <span>&gt;</span>
          <span className="max-w-[260px] truncate font-medium text-foreground">{product.name}</span>
        </nav>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[420px_1fr_320px]">
          {/* Image card */}
          <div className="h-fit rounded-3xl border border-border bg-card p-3 shadow-sm">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-[oklch(0.95_0.02_85)]">
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[var(--brand-orange)] px-2.5 py-1 text-[11px] font-bold text-white shadow">
                -{discount}%
              </span>
              <button
                onClick={() => setWish(!wish)}
                aria-label="Save to wishlist"
                className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white shadow transition hover:scale-105"
              >
                <span className={wish ? "text-[var(--brand-orange)]" : "text-muted-foreground"}>♡</span>
              </button>
              {product.images?.[activeImg] ? (
                <img src={optimizedImageUrl(product.images[activeImg], 1200)} alt={product.name} className="h-full w-full object-cover" fetchPriority="high" decoding="async" />
              ) : (
                <div className="grid h-full place-items-center text-muted-foreground">No image</div>
              )}
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {(product.images ?? []).slice(0, 5).map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${i === activeImg ? "border-[var(--brand-green)]" : "border-transparent"}`}
                >
                  <img src={optimizedImageUrl(img, 200)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            <div className="mt-4 border-t border-border pt-3">
              <div className="text-xs font-bold tracking-wide text-[var(--brand-green-deep)]">SHARE THIS PRODUCT</div>
              <div className="mt-2 flex gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(origin + "/product/" + product.id)}`} target="_blank" rel="noreferrer" aria-label="Share on WhatsApp" className="grid h-9 w-9 place-items-center rounded-full border border-border font-semibold transition hover:bg-muted">W</a>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(origin + "/product/" + product.id)}`} target="_blank" rel="noreferrer" aria-label="Share on Facebook" className="grid h-9 w-9 place-items-center rounded-full border border-border font-semibold transition hover:bg-muted">f</a>
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(origin + "/product/" + product.id)}`} target="_blank" rel="noreferrer" aria-label="Share on X" className="grid h-9 w-9 place-items-center rounded-full border border-border font-semibold transition hover:bg-muted">𝕏</a>
              </div>
            </div>
          </div>

          {/* Details card */}
          <div className="h-fit rounded-3xl border border-border bg-card p-5 shadow-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700 ring-1 ring-green-200">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
            </span>
            <h1 className="mt-3 font-serif text-2xl leading-tight text-[var(--brand-green-deep)]">{product.name}</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sold by{" "}
              <Link to="/store/$slug" params={{ slug: seller.slug }} className="font-semibold text-[var(--brand-green)] hover:underline">
                {seller.business_name}
              </Link>
              {product.category ? ` • ${product.category}` : ""}
            </p>

            {/* Best deal bar */}
            <div
              className="mt-4 flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm text-white"
              style={{ background: "linear-gradient(120deg, var(--brand-green-deep), var(--brand-green))" }}
            >
              <span className="font-bold">🔥 Best deal</span>
              <span className="font-mono text-xs">
                Ends in {String(timeLeft.h).padStart(2, "0")}:{String(timeLeft.m).padStart(2, "0")}:{String(timeLeft.s).padStart(2, "0")}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-2.5">
              <div className="text-3xl font-bold text-[var(--brand-green-deep)]">₦{shownPrice.toLocaleString()}</div>
              <div className="pb-1 text-base text-muted-foreground line-through">₦{oldPrice.toLocaleString()}</div>
              <div className="mb-1 rounded-full bg-[var(--brand-orange)] px-2 py-0.5 text-xs font-bold text-white">-{discount}%</div>
            </div>

            <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">🎉 Pay on JFT, get ₦{creditEarnedForBase(Number(product.price)).toLocaleString()} credit back for next time</p>
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-[var(--brand-orange)]" style={{ width: `${stockPct}%` }} />
              </div>
              <div className="mt-1.5 text-xs font-medium text-muted-foreground">
                {product.stock > 0 ? `${product.stock} items in stock — order soon` : "Sold out"}
              </div>
            </div>

            <div className="mt-2 text-xs text-muted-foreground">
              + shipping from <span className="font-bold text-foreground">₦1,000</span> to {locArea.split("(")[0].trim()}
            </div>

            <div className="mt-4">
              <div className="text-xs font-bold tracking-wide text-[var(--brand-green-deep)]">VARIATION AVAILABLE</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="rounded-full border border-[var(--brand-green)] bg-[oklch(0.95_0.03_150)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-green-deep)]">
                  {product.name.split(" ").slice(0, 3).join(" ")} — ₦{shownPrice.toLocaleString()}
                </button>
                <button className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium transition hover:border-[var(--brand-green)]">
                  More variants
                </button>
              </div>
            </div>

            {/* Qty + Add */}
            <div className="mt-5 flex gap-2.5">
              <div className="flex items-center gap-1 rounded-full border border-border bg-card px-1">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="grid h-9 w-9 place-items-center rounded-full text-lg hover:bg-muted">−</button>
                <span className="w-6 text-center text-sm font-bold">{qty}</span>
                <button onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity" className="grid h-9 w-9 place-items-center rounded-full text-lg hover:bg-muted">+</button>
              </div>
              {inCart ? (
                <Button asChild className="h-11 flex-1 rounded-full bg-[var(--brand-orange)] font-semibold text-white shadow-md shadow-orange-950/20 hover:bg-[oklch(0.62_0.19_45)]">
                  <Link to="/cart">Go to cart ({inCart.quantity})</Link>
                </Button>
              ) : (
                <Button
                  onClick={onAdd}
                  disabled={product.stock <= 0}
                  className="h-11 flex-1 rounded-full bg-[var(--brand-green)] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]"
                >
                  <ShoppingBag className="mr-2 h-4 w-4" /> {product.stock <= 0 ? "Sold out" : "Add to cart"}
                </Button>
              )}
            </div>

            {whatsapp ? (
              <a
                href={buildWhatsAppLink({ phone: whatsapp, productName: product.name, storeSlug: seller.slug })}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-bold text-white shadow-md transition hover:opacity-95"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            ) : (
              <Link
                to="/store/$slug"
                params={{ slug: seller.slug }}
                className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--brand-green)] text-sm font-semibold text-[var(--brand-green-deep)] transition hover:bg-[oklch(0.95_0.03_150)]"
              >
                <Store className="h-4 w-4" /> Visit {seller.business_name}
              </Link>
            )}

            <PriceDropWatch productId={product.id} price={shownPrice} />

            {product.description && (
              <div className="mt-5 border-t border-border pt-4">
                <h2 className="font-serif text-lg text-[var(--brand-green-deep)]">About this product</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">{product.description}</p>
              </div>
            )}
          </div>

          {/* Delivery & seller */}
          <div className="h-fit space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="text-xs font-bold tracking-wide text-[var(--brand-green-deep)]">DELIVERY &amp; RETURNS</div>
              <div className="mt-3 space-y-3 text-sm">
                <p className="flex gap-2.5">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]" />
                  <span>Fast delivery — pay on delivery, cash or bank transfer. Zero wahala.</span>
                </p>
                <p className="flex gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]" />
                  <span>Secure payments through JFT Stores checkout. In-app deals are protected — report an issue and JFT admin reviews the full chat.</span>
                </p>
                <p className="flex gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-green)]" />
                  <span>Easy returns if the item is not as described.</span>
                </p>
              </div>

              <div className="mt-4 text-xs font-bold text-[var(--brand-green-deep)]">Choose your location</div>
              <div className="mt-2 space-y-2">
                <select value={locLagos} onChange={(e) => setLocLagos(e.target.value)} className="w-full rounded-full border border-border bg-card px-4 py-2.5 text-sm">
                  <option>Port Harcourt</option>
                </select>
                <select value={locArea} onChange={(e) => setLocArea(e.target.value)} className="w-full rounded-full border border-border bg-card px-4 py-2.5 text-sm">
                  <option>ALL PORT HARCOURT</option>
                  <option>GRA</option>
                  <option>RUMUOLA</option>
                  <option>TRANS AMADI</option>
                  <option>WOJI</option>
                  <option>CHOBA</option>
                  <option>ELEME</option>
                  <option>OYIGBO</option>
                  <option>IKWERRE ROAD</option>
                  <option>ADA GEORGE</option>
                  <option>RUMUOKORO</option>
                  <option>PORT HARCOURT TOWN</option>
                </select>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Delivery fee <span className="font-bold text-foreground">₦1,000</span> • Ready for pickup in 1–3 days
              </p>
            </div>

            {/* Seller card */}
            <Link
              to="/store/$slug"
              params={{ slug: seller.slug }}
              className="group block overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className="flex items-center gap-3 px-4 py-3.5 text-white"
                style={{ background: "linear-gradient(120deg, var(--brand-green-deep), var(--brand-green))" }}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/15 font-serif text-lg font-bold ring-1 ring-white/40">
                  {seller.logo_url ? <img src={seller.logo_url} alt="" className="h-full w-full object-cover" /> : seller.business_name[0]}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold">{seller.business_name}</span>
                  <span className="block truncate text-xs text-white/85">Verified seller{seller.category ? ` • ${seller.category}` : ""}</span>
                </span>
              </div>
              <span className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-[var(--brand-green-deep)]">
                Visit Store
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--brand-green)] text-white transition group-hover:bg-[var(--brand-green-deep)]">→</span>
              </span>
            </Link>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-8 pb-10">
            <h2 className="font-serif text-[19px] leading-none text-[var(--brand-green-deep)] sm:text-2xl">
              More from {seller.business_name}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to="/product/$id"
                  params={{ id: r.id! }}
                  className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-3xl"
                >
                  <div
                    className="aspect-[4/3] bg-[oklch(0.95_0.02_85)]"
                    style={r.images?.[0] ? { backgroundImage: `url(${r.images[0]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                  />
                  <div className="p-3">
                    <div className="line-clamp-1 text-xs font-semibold">{r.name}</div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--brand-green-deep)]">₦{displayPrice(Number(r.price)).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  );
}
