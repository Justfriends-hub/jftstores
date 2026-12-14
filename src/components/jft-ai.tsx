import { useEffect, useRef, useState } from "react";
import { isShopPublic, liveShopOrFilter } from "@/lib/subscription";
import { Link } from "@tanstack/react-router";
import { Sparkles, X, Send, Store, ShoppingCart, Check, ArrowLeft, ChevronLeft, ChevronRight, Minus, Plus, Search, Bell, SlidersHorizontal } from "lucide-react";
import { useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { cleanStoreSlug } from "@/lib/store-slug-alias";
import { sanitizeSearchTerm } from "@/lib/search";
import { baseFromDisplay, displayPrice } from "@/lib/cashback";

type ProductHit = {
  id: string;
  name: string;
  price: number;
  images: string[] | null;
  category: string | null;
  description?: string | null;
  seller_id: string;
  sellers: { business_name: string; slug: string; whatsapp_number: string | null } | null;
};
type StoreHit = { business_name: string; slug: string; category: string | null };
type Msg = {
  role: "ai" | "user";
  text: string;
  products?: ProductHit[];
  stores?: StoreHit[];
};

const CHIPS = ["Show me all products", "Products under ₦20,000", "Which stores are live?", "How do I open a shop?", "How does negotiation work?", "How do I pay?"];


const KNOWLEDGE: Array<{ test: RegExp; text: string }> = [
  {
    test: /how.*(open|create|start|set ?up).*(shop|store)|set ?up.*(shop|store)|open.*free|become.*seller|start selling|sell here|sell on jft/,
    text: "Opening your shop is free and takes a few minutes:\n1. Create an account (or sign in with Google).\n2. Tap Sell / Open your free shop.\n3. Enter your shop name — your clean shop link is made for you, like jftstores.shop/store/your-shop.\n4. Add your WhatsApp number so buyers can chat with you.\n5. Add products with photos and naira prices from your dashboard.\nThen share your shop link on WhatsApp and Instagram. Want me to show which stores are live as examples?",
  },
  {
    test: /fee|cost|charge|commission|how much.*sell|pay.*sell|free/,
    text: "Opening a storefront on JFT Stores is free. You set your own prices in naira, buyers pay securely through Paystack checkout, and you arrange delivery with the buyer. Ask me how to open your shop if you want the steps.",
  },
  {
    test: /negotiat|haggle|offer|bargain|discount.*ask|price.*reduce/,
    text: "Yes, you can negotiate. Add the product to your cart, tap Negotiate Price, and make the seller an offer. If the seller accepts, your checkout total updates automatically to the agreed price. You can also chat with the seller on WhatsApp from their store page.",
  },
  {
    test: /pay|payment|paystack|card|transfer|ussd|checkout/,
    text: "Payment is secure through Paystack at checkout — card, bank transfer or USSD. One cart works across many stores, so you pay once even when buying from different shops. Never pay a seller outside the checkout for an order placed here, and keep your payment reference safe.",
  },
  {
    test: /deliver|shipping|transport|dispatch|nationwide|how long/,
    text: "Delivery is Port Harcourt based for now. After payment, message the seller on WhatsApp or in Messages to confirm your delivery cost and timing within Port Harcourt.",
  },
  {
    test: /refund|return|scam|protect|dispute|wrong|damaged|not.*deliver|problem.*order/,
    text: "If something goes wrong: message the seller first with your order and payment reference. Paying through JFT checkout (not outside it) is what lets your payment be traced and verified. Keep your Paystack reference — it proves your payment.",
  },
  {
    test: /whatsapp|chat.*seller|message.*seller|contact.*seller/,
    text: "Every store page has a WhatsApp chat button for signed-in users, and you can also message and negotiate inside JFT Stores from Messages. Sign in first so sellers can reply to you.",
  },
  {
    test: /forgot.*password|reset.*password|can't log|can.t sign|login problem/,
    text: "Go to Sign in, enter your email, and tap Forgot password? — a reset link will be emailed to you. You can also continue with Google if you signed up that way.",
  },
  {
    test: /create.*account|sign ?up|register|join/,
    text: "Tap Create an account, enter your full name, email and a password (at least 8 characters), or continue with Google. One free account lets you shop and open your own storefront.",
  },
  {
    test: /add.*product|upload.*product|list.*product|dashboard|manage.*shop|edit.*store|theme|banner|logo/,
    text: "From your seller dashboard you can add products with photos and naira prices, edit your store and theme, see orders and mark them fulfilled, and reply to customer messages. Sign in and tap My Shop to get there.",
  },
  {
    test: /order|track|bought|purchase.*status/,
    text: "After checkout, the seller confirms your order and arranges delivery with you. Message the seller on WhatsApp or in Messages with your payment reference to follow up on your order.",
  },
  {
    test: /promo|voucher|loyalty|points/,
    text: "Pay through the website and you get 5% back as JFT credit for your next order — it lands in your account automatically after payment. You can also negotiate: make the seller an offer in your cart and your total updates if they accept.",
  },
  {
    test: /categor|what.*sell|kind of.*product/,
    text: "Stores sell across Fashion & Apparel, Beauty & Skincare, Home & Decor, Food & Drink, Art & Crafts, Jewelry, Kids & Baby, Wellness and more. Ask me for a product or a budget and I'll search the live catalogue.",
  },
  {
    test: /who.*(you|jft)|about jft|what is jft|marketplace/,
    text: "JFT Stores is a marketplace for independent store owners in Nigeria — many stores, one cart. Shop small, live warm. Sellers get a free storefront with WhatsApp built in; buyers can negotiate and check out from many stores at once.",
  },
  {
    test: /^(hi|hello|hey|good (morning|afternoon|evening))\b/,
    text: "Hello! Ask me for a product, a budget like 'under 20000', which stores are live, or how to open your own free shop.",
  },
  {
    test: /thank|thanks|okay|ok|great|nice/,
    text: "You're welcome. Anything else — a product, a budget, live stores, or opening your own shop?",
  },
];

function parseBudget(q: string): number | null {
  const clean = q.replace(/,/g, "");
  const m =
    clean.match(/(?:under|below|less than|at most|within|budget(?: of)?|max(?:imum)?)\s*(?:₦|ngn|naira)?\s*(\d+(?:\.\d+)?)\s*(k)?/i) ??
    clean.match(/(?:₦|ngn|naira)\s*(\d+(?:\.\d+)?)\s*(k)?/i) ??
    clean.match(/\b(\d+(?:\.\d+)?)k\b/i);
  if (!m) return null;
  const hasK = m[2] === "k" || /k\b/i.test(m[0]);
  const n = parseFloat(m[1]) * (hasK ? 1000 : 1);
  return n > 0 ? n : null;
}

const STOP = new Set(["show","me","all","the","a","an","i","want","need","looking","for","buy","get","find","please","products","product","items","item","under","below","less","than","cheap","cheapest","which","stores","store","shops","shop","are","live","how","do","sell","here","what","is","in","on","of","to","any","some","give","list","max","maximum","within","budget","ngn","naira","most"]);

export function JftAi() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [picks, setPicks] = useState<ProductHit[]>([]);
  const [selected, setSelected] = useState<{ list: ProductHit[]; index: number } | null>(null);
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "ai",
      text: "Hi, I'm JFT AI. Ask me anything about JFT Stores — products and budgets, live stores, opening your shop, negotiation, payment or delivery. Product answers come only from the real live catalogue.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

  useEffect(() => {
    if (!open || picks.length > 0) return;
    void (async () => {
      const { data } = await supabase
        .from("products")
        .select("id, name, price, images, category, description, seller_id, sellers(business_name, slug, whatsapp_number, status, trial_ends_at, subscription_period_end)")
        .eq("is_active", true)
        .order("price", { ascending: true })
        .limit(24);
      // Approved + live shops only — pending sellers' products 404 on click.
      if (data) setPicks((data as unknown as ProductHit[]).filter((p) => isShopPublic((p as unknown as { sellers?: never }).sellers)).slice(0, 6));
    })();
  }, [open, picks.length]);

  async function answer(raw: string): Promise<Msg> {
    const q = raw.toLowerCase().trim();
    const budget = parseBudget(q);
    const wantsStores = /store|shop|seller/.test(q) && !/product|buy|under|cheap/.test(q);
    const knowledge = KNOWLEDGE.find((k) => k.test.test(q));
    if (knowledge && !/under|below|cheap|show me|find/.test(q)) {
      return { role: "ai", text: knowledge.text };
    }
    const wantsSell = /sell|open.*shop|storefront|become.*seller/.test(q);
    const cheapest = /cheap|lowest|budget/.test(q);

    if (wantsSell) {
      return {
        role: "ai",
        text: "Opening a shop is free for the first month. After that it is ₦5,000/month or ₦50,000/year — if unpaid, the shop freezes (hidden from buyers) until renewed. Create an account, tap Sell, add your products and WhatsApp number, and share your shop link.",
      };
    }

    if (wantsStores) {
      const { data } = await supabase
        .from("sellers")
        .select("business_name, slug, category")
        .eq("status", "approved")
        .or(liveShopOrFilter())
        .limit(10);
      const stores = (data ?? []) as StoreHit[];
      return stores.length
        ? { role: "ai", text: `These stores are live on JFT Stores right now (${stores.length}):`, stores }
        : { role: "ai", text: "No live stores found right now. Check back soon — new shops join often." };
    }

    const terms = sanitizeSearchTerm(q)
      .split(" ")
      .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w) && !/^\d+k$/.test(w) && !/^₦?\d/.test(w));

    let query = supabase
      .from("products")
      .select("id, name, price, images, category, description, seller_id, sellers(business_name, slug, whatsapp_number, status, trial_ends_at, subscription_period_end)")
      .eq("is_active", true)
      .order("price", { ascending: cheapest || !!budget })
      .limit(24);
    if (budget) query = query.lte("price", baseFromDisplay(budget));
    if (terms.length) {
      const or = terms
        .map((t) => `name.ilike.%${t}%,description.ilike.%${t}%,category.ilike.%${t}%`)
        .join(",");
      query = query.or(or);
    }
    const { data } = await query;
    const products = ((data ?? []) as unknown as ProductHit[])
      .filter((p) => isShopPublic((p as unknown as { sellers?: never }).sellers))
      .filter((p) => !budget || displayPrice(Number(p.price)) <= budget)
      .sort((a, b) => Number(a.price) - Number(b.price))
      .slice(0, 6);

    if (!products.length) {
      return {
        role: "ai",
        text: budget
          ? `I couldn't find anything under ₦${budget.toLocaleString()} right now. Try a higher budget or ask me to show all products.`
          : "I couldn't find that in the live catalogue yet. Try another word, or ask me to show all products.",
      };
    }
    return {
      role: "ai",
      text: budget
        ? `Here's what I found under ₦${budget.toLocaleString()} — real prices, tap to open:`
        : cheapest
          ? "Cheapest live products right now:"
          : "Here's what I found in the live catalogue:",
      products,
    };
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setMsgs((m) => [...m, { role: "user", text: clean }]);
    setInput("");
    setBusy(true);
    try {
      const reply = await answer(clean);
      setMsgs((m) => [...m, reply]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "ai", text: "Sorry, I couldn't reach the catalogue just now. Please try again in a moment." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function openRecommendation(list: ProductHit[], index: number) {
    setSelected({ list, index });
    setQty(1);
  }

  function addToCart(p: ProductHit, quantity = 1) {
    add({
      productId: p.id,
      sellerId: p.seller_id,
      sellerSlug: p.sellers ? cleanStoreSlug(p.sellers.slug) : "",
      sellerName: p.sellers?.business_name ?? "JFT Stores",
      sellerWhatsApp: p.sellers?.whatsapp_number ?? null,
      productName: p.name,
      price: displayPrice(Number(p.price)),
      image: p.images?.[0] ?? null,
    }, quantity);
    setAdded((a) => ({ ...a, [p.id]: true }));
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Open JFT AI assistant"
        className="fixed bottom-[76px] right-4 z-50 flex h-12 items-center gap-1.5 rounded-full bg-[var(--brand-green)] px-4 font-bold text-white shadow-lg shadow-green-900/30 transition hover:bg-[var(--brand-green-deep)] md:bottom-6"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="text-sm">JFT AI</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white md:inset-auto md:bottom-[88px] md:right-4 md:h-[min(640px,calc(100dvh-120px))] md:w-[400px] md:overflow-hidden md:rounded-[28px] md:border md:border-border md:shadow-2xl">
          {!selected && msgs.length === 1 ? (
            <div className="flex items-center gap-3 px-5 pb-1 pt-5">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--brand-green)] font-serif text-sm font-bold text-white">JFT</span>
              <span className="flex-1" />
              <button type="button" aria-label="Search products" onClick={() => void send("Show me all products")} className="grid h-11 w-11 place-items-center rounded-full border border-border bg-white">
                <Search className="h-5 w-5" />
              </button>
              <span className="relative grid h-11 w-11 place-items-center rounded-full border border-border bg-white">
                <Bell className="h-5 w-5" />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500" />
              </span>
            </div>
          ) : (
          <div className="flex items-center gap-3 px-4 pb-2 pt-4">
            <button
              onClick={() => (selected ? setSelected(null) : setOpen(false))}
              aria-label={selected ? "Back to AI Shopping chat" : "Close JFT AI"}
              className="grid h-10 w-10 place-items-center rounded-full bg-[oklch(0.96_0.01_150)] text-[var(--brand-green-deep)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex-1 text-center">
              <p className="text-[15px] font-semibold">{selected ? "AI Recommendations" : "AI Shopping chat"}</p>
              <p className="text-[11px] text-muted-foreground">JFT AI · real products, real prices</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-green)] text-white">
              <Sparkles className="h-5 w-5" />
            </span>
          </div>
          )}


          {selected ? (
            (() => {
              const p = selected.list[selected.index];
              if (!p) return null;
              const lowest = Math.min(...selected.list.map((x) => Number(x.price)));
              const reasons = [
                Number(p.price) === lowest ? "Lowest price here" : "In live catalogue",
                "Real live price",
                p.category ?? `From ${p.sellers?.business_name ?? "JFT Stores"}`,
              ];
              const move = (dir: number) => {
                setSelected({ list: selected.list, index: (selected.index + dir + selected.list.length) % selected.list.length });
                setQty(1);
              };
              return (
                <div className="flex-1 overflow-y-auto px-4 pb-5 pt-1">
                  <div className="relative">
                    <span
                      className="block aspect-[4/3] w-full rounded-[28px] bg-[oklch(0.96_0.015_150)]"
                      style={p.images?.[0] ? { backgroundImage: `url(${p.images[0]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                    />
                    {selected.list.length > 1 && (
                      <>
                        <button type="button" aria-label="Previous recommendation" onClick={() => move(-1)} className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button type="button" aria-label="Next recommendation" onClick={() => move(1)} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--brand-green)] px-3 py-1 text-[11px] font-bold text-white">
                      AI Pick for you
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {reasons.map((r, ri) => (
                      <div key={r} className="text-center">
                        <p className={ri === 1 ? "text-[10px] font-bold text-[var(--brand-green-deep)]" : "text-[10px] text-muted-foreground"}>AI Reason</p>
                        <p className={ri === 1 ? "mt-1 rounded-2xl bg-[oklch(0.93_0.04_150)] px-2 py-2.5 text-[11px] font-bold text-[var(--brand-green-deep)]" : "mt-1 rounded-2xl bg-[oklch(0.97_0.005_150)] px-2 py-2.5 text-[11px] font-semibold"}>
                          {r}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-[28px] bg-[oklch(0.97_0.005_150)] px-5 py-5 text-center">
                    <p className="text-lg font-bold">{p.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.sellers?.business_name ?? "JFT Stores"}{p.category ? ` · ${p.category}` : ""}
                    </p>
                    {p.description && <p className="mx-auto mt-2 line-clamp-3 max-w-[300px] text-xs leading-relaxed text-muted-foreground">{p.description}</p>}
                    <p className="mt-3 text-2xl font-bold">₦{displayPrice(Number(p.price)).toLocaleString()}</p>
                    <Link to="/product/$id" params={{ id: p.id }} onClick={() => setOpen(false)} className="mt-2 inline-block text-xs font-bold text-[var(--brand-green-deep)] underline underline-offset-4">
                      View full product page
                    </Link>
                  </div>

                  <div className="mt-4 flex items-center gap-2 rounded-full border border-border bg-white p-1.5 shadow-sm">
                    <div className="flex items-center gap-1 pl-1">
                      <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-9 w-9 place-items-center rounded-full bg-[oklch(0.96_0.01_150)]">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button type="button" aria-label="Increase quantity" onClick={() => setQty(qty + 1)} className="grid h-9 w-9 place-items-center rounded-full bg-[oklch(0.96_0.01_150)]">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(p, qty)}
                      className={added[p.id]
                        ? "flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[oklch(0.93_0.04_150)] text-sm font-bold text-[var(--brand-green-deep)]"
                        : "flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--brand-green)] text-sm font-bold text-white transition hover:bg-[var(--brand-green-deep)]"}
                    >
                      {added[p.id] ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                      {added[p.id] ? "Added to cart" : "Add to cart"}
                      <span aria-hidden="true">››</span>
                    </button>
                  </div>
                  <p className="mt-3 text-center text-[11px] text-muted-foreground">
                    {selected.index + 1} of {selected.list.length} · price from the live catalogue
                  </p>
                </div>
              );
            })()
          ) : (
          <>
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
            {msgs.length === 1 && (
              <div className="pt-2">
                <p className="mt-4 text-center text-[34px] font-light leading-[1.15]">
                  AI
                  <br />
                  <span className="font-normal underline decoration-[var(--brand-green)] decoration-2 underline-offset-4">Shopping</span>
                  <br />
                  <span className="font-bold">Assistant</span>
                </p>
                <form
                  onSubmit={(e) => { e.preventDefault(); void send(input || "Show me all products"); }}
                  className="mt-6 flex items-center gap-2 rounded-full bg-[oklch(0.96_0.005_150)] py-1.5 pl-5 pr-1.5"
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask AI to find products..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                  <button type="submit" aria-label="Ask AI" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black text-white">
                    <SlidersHorizontal className="h-5 w-5" />
                  </button>
                </form>
                {picks.length > 0 && (
                  <>
                    <div className="mt-6 text-center">
                      <span className="inline-block rounded-t-2xl bg-[#35c759] px-4 py-1.5 text-[11px] font-bold text-white">
                        AI Pick for you
                      </span>
                    </div>
                    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-[72px] pb-1">
                      {picks.map((p, pi) => (
                        <div key={p.id} className="w-[220px] shrink-0 snap-center overflow-hidden rounded-[28px] border border-border bg-[oklch(0.98_0.005_150)] shadow-sm">
                          <button type="button" aria-label={`View ${p.name} recommendation`} onClick={() => openRecommendation(picks, pi)} className="relative block w-full text-left">
                            <span
                              className="block aspect-square w-full bg-[oklch(0.96_0.015_150)]"
                              style={p.images?.[0] ? { backgroundImage: `url(${p.images[0]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                            />
                            <span className="absolute left-3 top-3 max-w-[75%] truncate text-[13px] font-semibold">{p.name}</span>
                            <span className="absolute right-3 top-3 text-sm text-muted-foreground">✕</span>
                            <span className="absolute bottom-3 right-3 rounded-full bg-[#35c759]/90 px-3 py-1.5 text-[12px] font-bold text-white">
                              ₦{displayPrice(Number(p.price)).toLocaleString()}
                            </span>
                          </button>
                          <div className="p-3">
                            <button
                              onClick={() => addToCart(p)}
                              className="flex h-10 w-full items-center gap-2 rounded-full border border-border bg-white px-3 text-xs font-semibold shadow-sm"
                            >
                              <span className="font-bold">1</span>
                              <span className="flex-1 text-center">{added[p.id] ? "Added ✓" : "Add to cart"}</span>
                              <span aria-hidden="true" className="text-muted-foreground">››</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-1.5">
                      {picks.slice(0, 5).map((p, pi) => (
                        <span key={p.id} className={pi === 0 ? "h-4 w-1.5 rounded-full bg-black" : "h-1.5 w-1.5 rounded-full bg-black/25"} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            {(msgs.length === 1 ? [] : msgs).map((m, i) => (
              <div key={i}>
                <div className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      m.role === "user"
                        ? "max-w-[82%] rounded-3xl rounded-br-md bg-[#35c759] px-4 py-3 text-sm text-white shadow-sm"
                        : "max-w-[88%] rounded-3xl rounded-bl-md bg-[oklch(0.96_0.01_150)] px-4 py-3 text-sm"
                    }
                  >
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>
                </div>

                {m.products && m.products.length > 0 && (
                  <div className="mt-3">
                    <span className="inline-block rounded-full bg-[oklch(0.93_0.03_150)] px-3 py-1 text-[11px] font-bold text-[var(--brand-green-deep)]">
                      {m.products.length} Product{m.products.length > 1 ? "s" : ""} Found
                    </span>
                    <div className="mt-2.5 grid grid-cols-2 gap-3">
                      {m.products.map((p, pi) => (
                        <div
                          key={p.id}
                          className={`relative overflow-hidden rounded-3xl border border-border bg-white shadow-sm ${pi % 2 ? "rotate-2" : "-rotate-1"}`}
                        >
                          {pi === 0 && (
                            <span className="absolute left-2 top-2 z-10 rounded-full bg-[var(--brand-green)] px-2.5 py-1 text-[10px] font-bold text-white">
                              AI Pick for you
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={`View ${p.name} recommendation`}
                            onClick={() => openRecommendation(m.products ?? [], pi)}
                            className="block w-full text-left"
                          >
                            <span
                              className="block aspect-square w-full bg-[oklch(0.96_0.015_150)]"
                              style={
                                p.images?.[0]
                                  ? { backgroundImage: `url(${p.images[0]})`, backgroundSize: "cover", backgroundPosition: "center" }
                                  : undefined
                              }
                            />
                          </button>
                          <div className="p-3">
                            <p className="truncate text-[13px] font-semibold">{p.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {p.sellers?.business_name ?? "JFT Stores"}
                              {p.category ? ` · ${p.category}` : ""}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              <span className="rounded-full bg-[oklch(0.95_0.02_150)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-green-deep)]">
                                {pi === 0 ? "Best match" : "In catalogue"}
                              </span>
                              <span className="rounded-full bg-[oklch(0.95_0.02_150)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-green-deep)]">
                                Real price
                              </span>
                            </div>
                            <p className="mt-2 text-base font-bold">
                              ₦{displayPrice(Number(p.price)).toLocaleString()}
                            </p>
                            <button
                              onClick={() => addToCart(p)}
                              className={
                                added[p.id]
                                  ? "mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[oklch(0.93_0.04_150)] text-[13px] font-bold text-[var(--brand-green-deep)]"
                                  : "mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand-green)] text-[13px] font-bold text-white transition hover:bg-[var(--brand-green-deep)]"
                              }
                            >
                              {added[p.id] ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                              {added[p.id] ? "Added" : "Add to cart"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {m.stores && (
                  <div className="mt-3 space-y-2">
                    {m.stores.map((s) => (
                      <Link
                        key={s.slug}
                        to="/store/$slug"
                        params={{ slug: cleanStoreSlug(s.slug) }}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-3xl border border-border bg-white p-3 shadow-sm transition hover:border-[var(--brand-green)]"
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--brand-green)] font-serif text-lg font-bold text-white">
                          {s.business_name[0]}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{s.business_name}</span>
                          {s.category && (
                            <span className="block truncate text-xs text-muted-foreground">{s.category}</span>
                          )}
                        </span>
                        <Store className="h-4 w-4 shrink-0 text-[var(--brand-orange)]" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <span className="inline-block rounded-full bg-[oklch(0.96_0.01_150)] px-3 py-1.5 text-xs text-muted-foreground">
                JFT AI is checking the catalogue…
              </span>
            )}
          </div>

          <div className="bg-white px-4 pb-5 pt-3">
            {msgs.length === 1 ? (
              <button
                type="button"
                onClick={() => void send(input || "Show me all products")}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#35c759] text-[15px] font-bold text-white shadow-lg shadow-green-600/25 transition hover:opacity-95"
              >
                <Sparkles className="h-5 w-5" /> Ask AI
              </button>
            ) : (
            <>
            <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {CHIPS.map((c) => (
                <button
                  key={c}
                  onClick={() => void send(c)}
                  className="shrink-0 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-[var(--brand-green-deep)] transition hover:border-[var(--brand-green)]"
                >
                  {c}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-center gap-2"
            >
              <div className="flex h-12 flex-1 items-center gap-2 rounded-full bg-[oklch(0.96_0.01_150)] px-4">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand-green)]" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Send"
                className="flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-[#35c759] px-5 text-sm font-bold text-white shadow transition hover:opacity-95"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </form>
            </>
            )}
          </div>
          </>
          )}
        </div>
      )}
    </>
  );
}
