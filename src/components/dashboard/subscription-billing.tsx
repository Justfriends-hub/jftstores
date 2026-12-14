import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PAYSTACK_PUBLIC_KEY } from "@/lib/paystack-config";
import {
  SUBSCRIPTION_PLANS, daysLeft, isOnTrial, isShopFrozen, shopLiveUntil,
  type SubscriptionFields, type SubscriptionPlanId,
} from "@/lib/subscription";
import { verifySubscriptionPayment } from "@/lib/subscription.functions";

type Props = {
  seller: SubscriptionFields & { id: string; business_name: string };
  email: string;
  onRenewed: () => void;
};

export function SubscriptionBilling({ seller, email, onRenewed }: Props) {
  const verify = useServerFn(verifySubscriptionPayment);
  const [paying, setPaying] = useState<SubscriptionPlanId | null>(null);
  const frozen = isShopFrozen(seller);
  const trial = isOnTrial(seller);
  const left = daysLeft(seller);
  const until = shopLiveUntil(seller);

  async function pay(planId: SubscriptionPlanId) {
    const plan = SUBSCRIPTION_PLANS[planId];
    setPaying(planId);
    try {
      const { default: PaystackPop } = await import("@paystack/inline-js");
      const reference = `jft-sub-${seller.id.slice(0, 8)}-${Date.now()}`;
      new PaystackPop().newTransaction({
        key: PAYSTACK_PUBLIC_KEY,
        email,
        amount: plan.price * 100,
        currency: "NGN",
        reference,
        metadata: { seller_id: seller.id, plan: planId, kind: "shop_subscription" },
        onSuccess: async (tx) => {
          try {
            await verify({ data: { reference: tx.reference, plan: planId } });
            toast.success("Subscription active — your shop is live.");
            onRenewed();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Payment verification failed");
          } finally { setPaying(null); }
        },
        onCancel: () => setPaying(null),
        onError: () => { toast.error("Payment could not start. Try again."); setPaying(null); },
      });
    } catch {
      toast.error("Payment could not start. Try again.");
      setPaying(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className={`rounded-3xl border p-5 shadow-sm ${frozen
        ? "border-red-300 bg-red-50"
        : "border-[var(--brand-green)]/30 bg-[oklch(0.97_0.02_150)]"}`}>
        <p className="font-serif text-xl text-[var(--brand-green-deep)]">
          {frozen ? "❄️ Your shop is frozen" : trial ? "Free trial active" : "Subscription active"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {frozen
            ? "Buyers cannot see your store or products right now. Renew below and your shop goes live again immediately — nothing is deleted."
            : `${left} day${left === 1 ? "" : "s"} left${until ? ` — covered until ${until.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}` : ""}. Renew early and the extra time adds on, you lose nothing.`}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.values(SUBSCRIPTION_PLANS)).map((plan) => (
          <div key={plan.id} className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{plan.label}</p>
            <p className="mt-1 font-serif text-3xl text-[var(--brand-green-deep)]">
              ₦{plan.price.toLocaleString()}<span className="text-base text-muted-foreground">/{plan.id === "monthly" ? "month" : "year"}</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {plan.id === "yearly" ? "2 months free vs monthly." : "Pay as you go, renew monthly."}
            </p>
            <Button
              onClick={() => pay(plan.id)}
              disabled={paying !== null}
              className="mt-4 h-11 w-full rounded-full bg-[var(--brand-orange)] font-semibold text-white hover:bg-[oklch(0.62_0.19_45)]"
            >
              {paying === plan.id ? "Opening payment…" : frozen ? `Renew — ${plan.blurb}` : `Pay ${plan.blurb}`}
            </Button>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Secure payment by Paystack. First month free for every new shop, then ₦5,000/month or ₦50,000/year.
      </p>
    </div>
  );
}

export function FrozenBanner({ seller }: { seller: SubscriptionFields }) {
  if (!isShopFrozen(seller)) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-300 bg-red-50 p-4 shadow-sm">
      <p className="text-sm font-semibold text-red-900">
        ❄️ Your shop is frozen — buyers can't see your store or products. Renew to go live again.
      </p>
      <Button asChild className="h-10 rounded-full bg-[var(--brand-orange)] px-4 font-semibold text-white hover:bg-[oklch(0.62_0.19_45)]">
        <a href="/dashboard?tab=billing">Renew now</a>
      </Button>
    </div>
  );
}
