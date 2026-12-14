import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { getSeoOrigin } from "@/lib/seo";
import { SellerOnboarding } from "@/components/onboarding/seller-onboarding";
import { uploadStoreImage, optimizedImageUrl } from "@/lib/cloudinary";
import { Store, MessageCircle, ShoppingBag, ArrowRight, Camera, ImagePlus, Check, Palette } from "lucide-react";
import { ThemePicker, type StoreTheme } from "@/components/theme-picker";
import { CategoryPicker } from "@/components/category-picker";

export const Route = createFileRoute("/sell")({
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "Open Your Shop — First Month Free | JFT Stores Nigeria" },
      { name: "description", content: "Open your online shop on JFT Stores — first month free. Buyers negotiate prices with you and pay protected on the website. WhatsApp, Paystack and Port Harcourt delivery built in." },
      { property: "og:title", content: "Open Your Shop — First Month Free | JFT Stores" },
      { property: "og:description", content: "Open your shop on JFT Stores, first month free. Negotiate with buyers, get paid protected through the website." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/sell` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Open Your Shop — First Month Free | JFT Stores" },
      { name: "twitter:description", content: "Open your shop on JFT Stores, first month free. Negotiate with buyers, get paid protected through the website." },
    ],
    links: [{ rel: "canonical", href: `${origin}/sell` }],
  };
  },
  component: SellPage,
});

type Seller = {
  id: string;
  business_name: string;
  slug: string;
  status: "pending" | "approved" | "rejected";
};

const RESERVED_SLUGS = new Set(["s","store","stores","admin","api","auth","cart","checkout","dashboard","login","register","sell","product","products","category","search","about","contact"]);
function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
}
function isBadSlug(input: string): boolean {
  const low = input.toLowerCase();
  return low.includes("http") || low.includes("wa.me") || low.includes("whatsapp") || low.includes("://") || low.includes("/") || low.length < 3 || RESERVED_SLUGS.has(low);
}
function buildSeoSlug(businessName: string, fallback?: string): string {
  // Prefer business name; never derive from WhatsApp URL. Ensure 3-60 chars, SEO-friendly
  let base = slugify(businessName);
  if (!base || isBadSlug(base)) base = fallback ? slugify(fallback) : "";
  if (!base || base.length < 3) base = `store-${Math.random().toString(36).slice(2, 6)}`;
  if (RESERVED_SLUGS.has(base) || base.length < 3) base = `${base}-shop`;
  return base.slice(0, 60);
}

function SellPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [seller, setSeller] = useState<Seller | null>(null);
  const [checking, setChecking] = useState(true);
  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Profile picture (logo) + cover photo are REQUIRED to open a shop —
  // no generic-looking stores (Mark, 14 Dec 2026).
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState<"logo" | "cover" | null>(null);
  const [photoError, setPhotoError] = useState("");
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const photosReady = Boolean(logoUrl && coverUrl);
  // Theme choice at creation (Mark, 14 Dec 2026) — variety of themes,
  // not just dashboard later. Default: first theme, clearly selected.
  const [themes, setThemes] = useState<StoreTheme[]>([]);
  const [themesLoading, setThemesLoading] = useState(true);
  const [themeId, setThemeId] = useState<string | null>(null);
  // Store categories (Mark, 14 Dec 2026): multi-select grouped into
  // Gadgets / Clothes batches. Signup choice counts as the first of
  // this month's two category choices — one more edit this month.
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryError, setCategoryError] = useState("");

  useEffect(() => {
    supabase.from("themes").select("id, slug, name, css_config").order("name")
      .then(({ data }) => {
        const list = (data ?? []) as StoreTheme[];
        setThemes(list);
        setThemeId((cur) => cur ?? list[0]?.id ?? null);
        setThemesLoading(false);
      });
  }, []);

  async function onPhoto(file: File, kind: "logo" | "cover") {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      toast.error("Use a JPG, PNG or WebP photo");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo is too big — max 5MB");
      return;
    }
    setUploading(kind);
    try {
      const url = await uploadStoreImage(file);
      if (kind === "logo") setLogoUrl(url);
      else setCoverUrl(url);
      setPhotoError("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo upload failed — try again");
    } finally {
      setUploading(null);
    }
  }

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login", replace: true });
      return;
    }
    supabase
      .from("sellers")
      .select("id,business_name,slug,status")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        setSeller((data as Seller) ?? null);
        setChecking(false);
      });
  }, [user, loading, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (categories.length === 0) {
      setCategoryError("Choose at least one category — Gadgets, Clothes, or any that fit what you sell.");
      toast.error("Choose at least one store category.");
      return;
    }
    if (!logoUrl || !coverUrl) {
      const missing = [!logoUrl && "profile picture", !coverUrl && "cover photo"].filter(Boolean).join(" and ");
      setPhotoError(`Add your ${missing} first — both photos are required to open your shop.`);
      toast.error(`Add your ${missing} first — both photos are required.`);
      return;
    }
    // Never use WhatsApp URL as slug — always derive from business name
    if (isBadSlug(slug) && slug) {
      toast.error("Store URL can't be a link. Using your business name instead.");
    }
    const candidate = isBadSlug(slug) ? "" : slug;
    const finalSlugBase = buildSeoSlug(businessName, candidate || slug);
    // ensure uniqueness — if taken, append -2, -3
    let finalSlug = finalSlugBase;
    let counter = 2;
    while (true) {
      const { data: exists } = await supabase.from("sellers").select("id").eq("slug", finalSlug).maybeSingle();
      if (!exists) break;
      finalSlug = `${finalSlugBase}-${counter}`.slice(0, 60);
      counter++;
      if (counter > 20) break;
    }
    setSubmitting(true);
    const { data, error } = await supabase
      .from("sellers")
      .insert({
        user_id: user.id,
        business_name: businessName,
        slug: finalSlug,
        description: description || null,
        whatsapp_number: whatsapp || null,
        logo_url: logoUrl,
        banner_url: coverUrl,
        theme_id: themeId,
        categories,
        category: categories[0],
        // Explicit: new shops start pending admin approval (DB column has
        // no default, so omitting this left status null — invisible to
        // the approval flow and inconsistent everywhere status is read).
        status: "pending",
      })
      .select("id,business_name,slug,status")
      .single();
    setSubmitting(false);
    if (error) {
      // One store per user (unique index on sellers.user_id): a second
      // creation lands here — send them to their existing store instead.
      if (/sellers_user_id|one store/i.test(error.message)) {
        toast.error("You already have a store — one store per user.");
        const { data: mine } = await supabase.from("sellers").select("id,business_name,slug,status").eq("user_id", user.id).limit(1).maybeSingle();
        if (mine) setSeller(mine as Seller);
        return;
      }
      return toast.error(error.message.includes("duplicate") ? `URL /store/${finalSlug} taken, try another` : error.message);
    }
    setSeller(data as Seller);
    toast.success(`Storefront submitted! Your URL is /store/${finalSlug} — add products to get indexed.`);
  };

  if (loading || checking) {
    return <PageShell><div className="mx-auto max-w-2xl px-4 py-16">Loading…</div></PageShell>;
  }

  if (seller) {
    return (
      <PageShell>
        <SellerOnboarding />
        <section className="mx-auto max-w-2xl px-4 py-5 pb-14 sm:px-6 sm:py-8">
          <header className="ankara-pattern overflow-hidden rounded-[2rem] p-5 text-white shadow-md sm:p-6">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-green-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
            </span>
            <h1 className="mt-2.5 truncate font-serif text-3xl leading-tight sm:text-4xl">{seller.business_name}</h1>
            <p className="mt-2 text-sm text-white/90">You already have a store — one store per user. Manage it from My store.</p>
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-[var(--brand-green-deep)] shadow-sm">
                <span className={`h-2 w-2 rounded-full ${seller.status === "approved" ? "bg-green-500" : "bg-[var(--brand-orange)]"}`} />
                Status: {seller.status === "approved" ? "Approved — live" : seller.status === "rejected" ? "Rejected" : "Pending review"}
              </span>
            </div>
          </header>
          {seller.status !== "approved" && seller.status !== "rejected" && (
            <p className="mt-4 rounded-3xl border border-[var(--brand-orange)]/50 bg-[oklch(0.98_0.02_70)] p-4 text-sm shadow-sm">
              <strong>Your store is pending review.</strong> You can add products, photos and
              your theme from your dashboard right now while it is being reviewed. Buyers
              cannot see your store yet — once approved, everything you added shows to buyers.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="h-11 rounded-full bg-[var(--brand-orange)] px-5 font-semibold text-white shadow-md shadow-orange-950/30 hover:bg-[oklch(0.62_0.19_45)]">
              <Link to="/dashboard">My store</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full border-[var(--brand-green)] px-5 font-semibold text-[var(--brand-green-deep)] hover:bg-[oklch(0.95_0.03_150)]">
              <Link to="/store/$slug" params={{ slug: seller.slug }}>{seller.status === "approved" ? "View my storefront" : "Preview my store (only you)"}</Link>
            </Button>
          </div>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <SellerOnboarding />
      <section className="mx-auto max-w-2xl px-4 py-4 pb-14 sm:px-6 sm:py-8">
        <header className="ankara-pattern overflow-hidden rounded-[2rem] px-5 py-4 text-white shadow-md">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-green-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
          </span>
          <h1 className="mt-2 font-serif text-[26px] leading-tight sm:text-4xl">
            Open your <em className="text-[var(--brand-orange)]">free shop</em>
          </h1>
          <p className="mt-1.5 text-sm text-white/85">
            Tell us about your business. You can refine everything later from your dashboard.
          </p>
        </header>

        <form onSubmit={onSubmit} className="mt-3.5 space-y-3 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <div>
            <Label htmlFor="bn">Business name</Label>
            <Input id="bn" required value={businessName} onChange={(e) => { setBusinessName(e.target.value); if (!slug) setSlug(slugify(e.target.value)); }} placeholder="Your business name" className="mt-1 h-11 rounded-full px-4" />
          </div>
          <div className="rounded-3xl border border-[var(--brand-orange)]/40 bg-[oklch(0.98_0.02_70)] p-3.5">
            <p className="text-sm font-bold text-[var(--brand-green-deep)]">Your shop photos <span className="text-[var(--brand-orange)]">*</span></p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Both are required — your shop can't open without them. This is how buyers recognise you.</p>
            <div className="mt-3">
              <Label htmlFor="cover">Cover photo <span className="text-[var(--brand-orange)]">*</span></Label>
              <button type="button" onClick={() => coverRef.current?.click()} className="relative mt-1 block h-28 w-full overflow-hidden rounded-3xl border-2 border-dashed border-[var(--brand-green)]/40 bg-background text-center">
                {coverUrl ? (
                  <img src={optimizedImageUrl(coverUrl, 800)} alt="Your cover" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1 px-4 text-sm font-semibold text-[var(--brand-green-deep)]">
                    <ImagePlus className="h-6 w-6 text-[var(--brand-orange)]" />
                    {uploading === "cover" ? "Uploading…" : "Tap to add cover photo"}
                    <span className="text-[11px] font-normal text-muted-foreground">Wide photo of your shop or products</span>
                  </span>
                )}
                {coverUrl && <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[var(--brand-green)] px-2 py-0.5 text-[11px] font-bold text-white"><Check className="h-3 w-3" /> Added — tap to change</span>}
              </button>
              <input ref={coverRef} id="cover" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void onPhoto(f, "cover"); }} />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button type="button" onClick={() => logoRef.current?.click()} aria-label="Add profile picture" className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed border-[var(--brand-green)]/40 bg-background">
                {logoUrl ? (
                  <img src={optimizedImageUrl(logoUrl, 300)} alt="Your profile" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-6 w-6 text-[var(--brand-orange)]" />
                )}
              </button>
              <div className="min-w-0">
                <Label htmlFor="logo">Profile picture (logo) <span className="text-[var(--brand-orange)]">*</span></Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {uploading === "logo" ? "Uploading…" : logoUrl ? "Added ✓ — tap the photo to change it." : "Tap the circle to add your logo or shop photo."}
                </p>
              </div>
              <input ref={logoRef} id="logo" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void onPhoto(f, "logo"); }} />
            </div>
            {photoError && <p role="alert" className="mt-2.5 text-xs font-semibold text-red-600">{photoError}</p>}
          </div>
          <div>
            <Label htmlFor="sl">Storefront URL</Label>
            <div className="mt-1 flex h-11 items-center gap-1 rounded-full border border-input bg-background pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-[var(--brand-green)]/40">
              <span className="shrink-0 text-sm font-medium text-muted-foreground">jftstores.shop/store/</span>
              <Input id="sl" required value={slug} onChange={(e) => {
                const v = slugify(e.target.value);
                if (v.includes("http") || v.includes("wa-me")) return; // block WhatsApp URLs
                setSlug(v);
              }} placeholder="your-shop-name" className="h-10 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0" />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">3–60 characters, letters, numbers and hyphens only. This is your permanent shop link.</p>
          </div>
          <div>
            <Label htmlFor="desc">Short description</Label>
            <Textarea id="desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What do you sell?" className="mt-1 rounded-3xl px-4 py-2.5" />
          </div>
          <div className="rounded-3xl border border-border bg-background/60 p-3.5">
            <p className="text-sm font-bold text-[var(--brand-green-deep)]">What do you sell? <span className="text-[var(--brand-orange)]">*</span></p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Choose every category that fits — sell phones and clothes? Pick from both batches.
              You can choose or edit categories twice a month; this signup choice counts as the
              first, so you get one more change this month.
            </p>
            <div className="mt-3">
              <CategoryPicker value={categories} onChange={(next) => { setCategories(next); if (next.length) setCategoryError(""); }} />
            </div>
            {categoryError && <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{categoryError}</p>}
          </div>
          <div className="rounded-3xl border border-border bg-background/60 p-3.5">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--brand-green-deep)]">
              <Palette className="h-4 w-4 text-[var(--brand-orange)]" /> Choose your shop theme
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Pick the colours buyers see on your storefront. The first theme is selected by default — tap another to change it. You can change it anytime later in your dashboard.
            </p>
            <div className="mt-3">
              <ThemePicker themes={themes} themeId={themeId} onSelect={setThemeId} loading={themesLoading} />
            </div>
          </div>
          <div>
            <Label htmlFor="wa">WhatsApp number (optional)</Label>
            <Input id="wa" placeholder="+234 …" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="mt-1 h-11 rounded-full px-4" />
          </div>
          <Button type="submit" disabled={submitting || uploading !== null || !photosReady} className="h-11 w-full rounded-full bg-[var(--brand-green)] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)] disabled:opacity-50">
            {submitting ? "Submitting…" : uploading ? "Uploading photo…" : photosReady ? "Open my free shop" : "Add both photos to open your shop"}
            {!submitting && <ArrowRight className="ml-1.5 h-4 w-4" />}
          </Button>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-medium text-[var(--brand-green-deep)]">
            <span className="inline-flex items-center gap-1"><Store className="h-3.5 w-3.5 text-[var(--brand-orange)]" /> First month free, then ₦5,000/month or ₦50,000/year</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5 text-[var(--brand-orange)]" /> WhatsApp built in</span>
            <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5 text-[var(--brand-orange)]" /> One cart checkout</span>
          </div>
        </form>
      </section>
    </PageShell>
  );
}
