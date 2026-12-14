import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { PAYSTACK_PUBLIC_KEY } from "@/lib/paystack-config";
import { verifyPaystackAndCreateOrder, computeVerifiedTotal } from "@/lib/checkout.functions";
import { deliveryQuotes } from "@/lib/logistics.functions";
import { myCredits } from "@/lib/cashback.functions";
import { baseFromDisplay, creditEarnedForBase } from "@/lib/cashback";
import { PH_AREAS } from "@/lib/constants";
import { NegotiateButton } from "@/components/chat/chat-drawer";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Securely pay for your order from independent sellers on JFT STORES — MARKETPLACE." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Checkout — JFT STORES — MARKETPLACE" },
      { property: "og:description", content: "Securely pay for your order from independent sellers on JFT STORES — MARKETPLACE." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { items, total, originalTotal, savings, count, bySeller, clear } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const verify = useServerFn(verifyPaystackAndCreateOrder);
  const computeTotal = useServerFn(computeVerifiedTotal);
  const getQuotes = useServerFn(deliveryQuotes);
  const fetchCredits = useServerFn(myCredits);
  const [creditBalance, setCreditBalance] = useState(0);
  const [useCredit, setUseCredit] = useState(true);
  useEffect(() => { fetchCredits().then((c) => setCreditBalance(c.balance)).catch(() => {}); }, []); // eslint-disable-line
  const creditApplied = useCredit ? Math.min(creditBalance, total) : 0;
  const creditEarned = creditEarnedForBase(baseFromDisplay(total - creditApplied));
  const [area, setArea] = useState<string>("Rumuola");
  const [quotes, setQuotes] = useState<{ companyId: string; companyName: string; fee: number }[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  useEffect(() => {
    getQuotes({ data: { area: area as never } })
      .then((q) => { setQuotes(q); setCompanyId(q[0]?.companyId ?? null); })
      .catch(() => { setQuotes([]); setCompanyId(null); });
  }, [area]); // eslint-disable-line react-hooks/exhaustive-deps
  const sellerCount = bySeller.length;
  const deliveryFee = (quotes.find((q) => q.companyId === companyId)?.fee ?? 0) * sellerCount;
  const grandTotal = total - creditApplied + deliveryFee;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("jfts.delivery.v1");
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.address) setAddress(saved.address);
      }
    } catch { /* noop */ }
  }, []);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    setEmail((e) => e || user.email || "");
    setName((n) => n || (user.user_metadata?.full_name as string) || "");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!loading && user && count === 0 && !paying) {
      // empty cart — bounce back
      navigate({ to: "/cart", replace: true });
    }
  }, [count, loading, user, paying, navigate]);

  async function handlePay() {
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error("Please fill in your name, email and phone number");
      return;
    }
    if (!address.trim()) {
      toast.error("Please add your delivery address in Port Harcourt");
      return;
    }
    try {
      localStorage.setItem("jfts.delivery.v1", JSON.stringify({ address: address.trim() }));
    } catch { /* noop */ }
    if (count === 0) return;
    setPaying(true);
    try {
      // Get server-verified total (applies accepted negotiations, ignores expired)
      const { total: verifiedTotal } = await computeTotal({
        data: {
          deliveryArea: area, logisticsCompanyId: companyId, useCredit,
          items: items.map((i) => ({
            productId: i.productId, sellerId: i.sellerId, productName: i.productName,
            price: i.price, quantity: i.quantity, negotiationId: i.negotiationId ?? null,
          })),
        },
      });
      const { default: PaystackPop } = await import("@paystack/inline-js");
      const ref = `JFS-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const paystack = new PaystackPop();
      paystack.newTransaction({
        key: PAYSTACK_PUBLIC_KEY,
        email: email.trim(),
        amount: Math.round(verifiedTotal * 100),
        currency: "NGN",
        reference: ref,
        firstName: name.trim(),
        phone: phone.trim(),
        onSuccess: (tx: { reference: string }) => {
          void (async () => {
            try {
              const res = await verify({
                data: {
                  reference: tx.reference,
                  customerName: name.trim(),
                  customerEmail: email.trim(),
                  customerPhone: phone.trim(),
                  deliveryAddress: address.trim(), deliveryArea: area, logisticsCompanyId: companyId, useCredit,
                          deliveryLat: null,
                  deliveryLng: null,
                  items: items.map((i) => ({
                    productId: i.productId,
                    sellerId: i.sellerId,
                    productName: i.productName,
                    price: i.price,
                    quantity: i.quantity,
                    negotiationId: i.negotiationId ?? null,
                  })),
                },
              });
              clear();
              toast.success("Payment confirmed");
              navigate({ to: "/checkout/success", search: { order: res.orderId ?? "" } });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Could not verify payment");
              setPaying(false);
            }
          })();
        },
        onCancel: () => {
          toast("Payment cancelled");
          setPaying(false);
        },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start payment");
      setPaying(false);
    }
  }

  if (loading) return <PageShell><div className="mx-auto max-w-5xl px-4 py-12">Loading…</div></PageShell>;

  return (
    <PageShell>
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-12 sm:px-6 pb-32 md:pb-12">
        <Link to="/cart" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-[var(--brand-green-deep)]">
          <ArrowLeft className="h-4 w-4" /> Back to cart
        </Link>
        <h1 className="mt-3 font-serif text-[28px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">Check<em className="text-[var(--brand-orange)]">out</em></h1>
        <p className="mt-1 text-sm text-muted-foreground">Secure payment powered by Paystack.</p>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_360px]">
          {/* Order summary - shows first on mobile */}
          <aside className="order-1 h-fit rounded-3xl border border-border bg-card p-5 shadow-sm md:order-2">
            <h2 className="font-serif text-lg text-[var(--brand-green-deep)]">Order summary</h2>
            <div className="mt-4 space-y-4 max-h-[50vh] overflow-y-auto">
              {bySeller.map((g) => (
                <div key={g.sellerId} className="border-b border-border pb-3 last:border-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--brand-green-deep)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />{g.sellerName}</div>
                  <ul className="mt-2 space-y-3">
                    {g.items.map((it) => {
                      const negotiated = typeof it.negotiatedPrice === "number" && it.negotiatedPrice < it.price;
                      const line = (negotiated ? it.negotiatedPrice! : it.price) * it.quantity;
                      return (
                        <li key={it.productId} className="flex gap-3 text-sm">
                          <div
                            className="h-12 w-12 shrink-0 rounded-xl bg-[oklch(0.95_0.02_85)]"
                            style={it.image ? { backgroundImage: `url(${it.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{it.productName}</div>
                            {negotiated ? (
                              <>
                                <div className="text-xs text-muted-foreground line-through">₦{(it.price * it.quantity).toLocaleString()}</div>
                                <div className="text-xs text-emerald-700 dark:text-emerald-400">-₦{((it.price - it.negotiatedPrice!) * it.quantity).toLocaleString()}</div>
                                <div className="text-sm font-semibold">× {it.quantity} · ₦{line.toLocaleString()}</div>
                              </>
                            ) : (
                              <div className="text-xs text-muted-foreground">× {it.quantity} · ₦{line.toLocaleString()}</div>
                            )}
                            {!negotiated && (
                              <div className="mt-1.5">
                                <NegotiateButton sellerId={it.sellerId} productId={it.productId} className="h-8 text-xs px-3" label="Negotiate Price 💬" />
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-2 flex justify-between text-xs">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-semibold">₦{g.subtotal.toLocaleString()}</span>
                  </div>
                  {g.savings > 0 && (
                    <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                      You saved ₦{g.savings.toLocaleString()} here 🎉
                    </div>
                  )}
                </div>
              ))}
            </div>
            {savings > 0 && (
              <div className="mt-3 text-xs text-emerald-700 dark:text-emerald-400 text-right">
                Total savings: -₦{savings.toLocaleString()} 🎉
              </div>
            )}
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-muted-foreground">Items subtotal</span>
              <span className="font-bold">₦{total.toLocaleString()}</span>
            </div>
            <div className="mt-2 flex justify-between text-xs">
              <span className="text-muted-foreground">Delivery (Port Harcourt)</span>
              <span className="font-semibold">{deliveryFee > 0 ? `₦${deliveryFee.toLocaleString()}` : "No company for this area yet"}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Delivery by {quotes.find((q) => q.companyId === companyId)?.companyName ?? "a JFT logistics partner"} to {area}. Track it in My orders; give the rider your delivery code on arrival.</p>
            {creditBalance > 0 && (
              <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--brand-green)]/40 bg-[oklch(0.97_0.03_150)] p-3 text-sm">
                <span><span className="font-bold text-[var(--brand-green-deep)]">Use my JFT credit</span><br />
                <span className="text-xs text-muted-foreground">Balance ₦{creditBalance.toLocaleString()} · applies to items</span></span>
                <span className="flex items-center gap-2 font-bold">-₦{creditApplied.toLocaleString()}
                  <input type="checkbox" checked={useCredit} onChange={(e) => setUseCredit(e.target.checked)} className="h-5 w-5 accent-[var(--brand-green)]" /></span>
              </label>
            )}
            <p className="mt-3 rounded-2xl bg-[oklch(0.98_0.02_70)] p-3 text-xs font-semibold text-[var(--brand-green-deep)]">
              🎉 Pay on JFT, get 5% back — this order earns you ₦{creditEarned.toLocaleString()} credit for next time.
            </p>
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">Grand total</span>
              <div className="text-right">
                {savings > 0 && <div className="text-xs text-muted-foreground line-through">₦{originalTotal.toLocaleString()}</div>}
                <span className="font-serif text-2xl font-bold text-[var(--brand-green-deep)]">₦{grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </aside>

          {/* Customer details */}
          <div className="order-2 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6 md:order-1">
            <h2 className="font-serif text-lg text-[var(--brand-green-deep)]">Your details</h2>
            <p className="mt-1 text-xs text-muted-foreground">Sellers use these to confirm and ship your order.</p>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Adaeze Okeke" autoComplete="name" className="mt-1.5 h-12 rounded-full px-4" />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-1.5 h-12 rounded-full px-4" />
              </div>
              <div>
                <Label htmlFor="phone">Phone number</Label>
                <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 800 000 0000" autoComplete="tel" className="mt-1.5 h-12 rounded-full px-4" />
              </div>
              <div>
                <Label htmlFor="address">Delivery address (Port Harcourt)</Label>
                <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, street, area — e.g. 12 Aba Road, Rumuola" autoComplete="street-address" className="mt-1.5 h-12 rounded-full px-4" />
              </div>
              <div>
                <Label htmlFor="area">Delivery area</Label>
                <select id="area" value={area} onChange={(e) => setArea(e.target.value)} className="mt-1.5 h-12 w-full rounded-full border border-border bg-card px-4">
                  {PH_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <Label>Logistics company</Label>
                {quotes.length === 0
                  ? <p className="mt-1.5 text-sm text-muted-foreground">No approved company covers {area} yet — order still goes through, JFT will arrange delivery.</p>
                  : <div className="mt-1.5 space-y-2">{quotes.map((q) => (
                      <button key={q.companyId} type="button" onClick={() => setCompanyId(q.companyId)}
                        className={`flex w-full items-center justify-between rounded-full border px-4 py-3 text-sm font-semibold ${companyId === q.companyId ? "border-[var(--brand-green)] bg-[oklch(0.95_0.03_150)]" : "border-border bg-card"}`}>
                        <span>{q.companyName}</span><span>₦{q.fee.toLocaleString()}{sellerCount > 1 ? ` × ${sellerCount} stores` : ""}</span>
                      </button>))}</div>}
              </div>
            </div>

            <Button
              onClick={handlePay}
              disabled={paying || count === 0}
              size="lg"
              className="mt-6 hidden h-12 w-full rounded-full bg-[var(--brand-green)] text-base font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)] md:flex"
            >
              {paying ? "Processing…" : `Pay ₦${grandTotal.toLocaleString()} with Paystack`}
            </Button>
            <p className="mt-3 hidden md:flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" /> Encrypted · verified server-side · In-app deals protected: report an issue, admin reviews the chat
            </p>
          </div>
        </div>
      </section>

      {/* Sticky pay button on mobile */}
      <div className="fixed inset-x-0 bottom-[62px] z-40 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
        <Button
          onClick={handlePay}
          disabled={paying || count === 0}
          size="lg"
          className="h-12 w-full rounded-full bg-[var(--brand-green)] text-base font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]"
        >
          {paying ? "Processing…" : `Pay ₦${grandTotal.toLocaleString()}`}
        </Button>
      </div>
    </PageShell>
  );
}
