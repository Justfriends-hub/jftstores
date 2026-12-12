import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, X, Send, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cleanStoreSlug } from "@/lib/store-slug-alias";
import { sanitizeSearchTerm } from "@/lib/search";

type ProductHit = {
  id: string;
  name: string;
  price: number;
  images: string[] | null;
  category: string | null;
  sellers: { business_name: string; slug: string } | null;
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
    text: "Delivery is arranged between you and the seller after payment — many sellers deliver nationwide. Message the seller on WhatsApp or in Messages to confirm delivery cost and timing before or right after you order.",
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
    test: /coupon|promo|voucher|loyalty|points/,
    text: "Coupons are not live yet. Right now the best way to save is Negotiate Price in your cart — make the seller an offer and your total updates if they accept.",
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
        text: "Opening a shop is free. Create an account, tap Sell, add your products and WhatsApp number, and share your shop link. Tap a chip below or ask me for products.",
      };
    }

    if (wantsStores) {
      const { data } = await supabase
        .from("sellers")
        .select("business_name, slug, category")
        .eq("status", "approved")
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
      .select("id, name, price, images, category, sellers(business_name, slug)")
      .eq("is_active", true)
      .order("price", { ascending: cheapest || !!budget })
      .limit(6);
    if (budget) query = query.lte("price", budget);
    if (terms.length) {
      const or = terms
        .map((t) => `name.ilike.%${t}%,description.ilike.%${t}%,category.ilike.%${t}%`)
        .join(",");
      query = query.or(or);
    }
    const { data } = await query;
    const products = ((data ?? []) as unknown as ProductHit[])
      .filter((p) => !budget || Number(p.price) <= budget)
      .sort((a, b) => Number(a.price) - Number(b.price));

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
        <div className="fixed bottom-[136px] right-4 z-50 flex h-[min(560px,calc(100dvh-160px))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl md:bottom-[88px]">
          <div className="ankara-pattern px-5 py-4 text-white">
            <div className="flex items-center gap-2 font-serif text-lg">
              <Sparkles className="h-5 w-5 text-[var(--brand-orange)]" />
              JFT <em className="text-[var(--brand-orange)]">AI</em>
            </div>
            <p className="mt-0.5 text-xs text-white/85">Ask about products, stores, selling, payment — anything JFT.</p>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[oklch(0.98_0.01_85)] p-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-md bg-[var(--brand-green)] px-3.5 py-2.5 text-sm text-white"
                      : "w-full max-w-[92%] rounded-2xl rounded-bl-md border border-border bg-white px-3.5 py-2.5 text-sm shadow-sm"
                  }
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.products && (
                    <div className="mt-2.5 space-y-2">
                      {m.products.map((p) => (
                        <Link
                          key={p.id}
                          to="/product/$id"
                          params={{ id: p.id }}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-2xl border border-border p-2 transition hover:border-[var(--brand-green)]"
                        >
                          <span
                            className="h-11 w-11 shrink-0 rounded-xl bg-[oklch(0.95_0.02_85)]"
                            style={
                              p.images?.[0]
                                ? { backgroundImage: `url(${p.images[0]})`, backgroundSize: "cover", backgroundPosition: "center" }
                                : undefined
                            }
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold">{p.name}</span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {p.sellers?.business_name ?? "JFT Stores"}
                              {p.category ? ` • ${p.category}` : ""}
                            </span>
                          </span>
                          <span className="shrink-0 text-[13px] font-bold text-[var(--brand-green-deep)]">
                            ₦{Number(p.price).toLocaleString()}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.stores && (
                    <div className="mt-2.5 space-y-2">
                      {m.stores.map((s) => (
                        <Link
                          key={s.slug}
                          to="/store/$slug"
                          params={{ slug: cleanStoreSlug(s.slug) }}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-2xl border border-border p-2.5 transition hover:border-[var(--brand-green)]"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--brand-green)] font-serif font-bold text-white">
                            {s.business_name[0]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold">{s.business_name}</span>
                            {s.category && (
                              <span className="block truncate text-[11px] text-muted-foreground">{s.category}</span>
                            )}
                          </span>
                          <Store className="h-4 w-4 shrink-0 text-[var(--brand-orange)]" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-xs text-muted-foreground">JFT AI is checking the catalogue…</p>}
          </div>

          <div className="border-t border-border bg-white p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {CHIPS.map((c) => (
                <button
                  key={c}
                  onClick={() => void send(c)}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-green-deep)] transition hover:border-[var(--brand-green)]"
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
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for a product or budget…"
                className="h-11 flex-1 rounded-full border border-border px-4 text-sm outline-none focus:border-[var(--brand-green)]"
              />
              <button
                type="submit"
                aria-label="Send"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--brand-orange)] text-white shadow transition hover:opacity-95"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
