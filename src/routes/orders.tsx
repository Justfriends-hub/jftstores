import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PackageSearch } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { myDeliveries } from "@/lib/deliveries.functions";
import {
  DeliveryTimeline, ConfirmReceivedButton,
  type Delivery, type DeliveryEvent,
} from "@/components/delivery";
import { ReportIssueButton } from "@/components/report-issue";
import { CreditWallet } from "@/components/credit-wallet";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Your orders & delivery tracking — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Track your JFT Stores deliveries and confirm when your item arrives." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OrdersPage,
});

type Group = Awaited<ReturnType<typeof myDeliveries>>[number];

function OrdersPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const fetchMine = useServerFn(myDeliveries);
  const [groups, setGroups] = useState<Group[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try { setGroups(await fetchMine()); }
    finally { setReady(true); }
  }, [fetchMine]);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/login", replace: true }); return; }
    void load();
  }, [user, loading, navigate, load]);

  if (loading || !ready) {
    return <PageShell><div className="mx-auto max-w-3xl px-4 py-12">Loading…</div></PageShell>;
  }

  return (
    <PageShell>
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <h1 className="font-serif text-[28px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">
          Your orders &amp; <em className="text-[var(--brand-orange)]">delivery</em>
        </h1>
        <CreditWallet />

        {groups.length === 0 ? (
          <Card className="rounded-3xl border-dashed shadow-sm">
            <CardContent className="space-y-3 p-8 text-center">
              <PackageSearch className="mx-auto h-8 w-8 text-[var(--brand-orange)]" />
              <p className="text-sm text-muted-foreground">
                No orders yet. When you buy from a store, your delivery tracking will show here.
              </p>
              <Button asChild className="rounded-full bg-[var(--brand-green)] text-white">
                <Link to="/stores">Browse stores</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          groups.map((g) => (
            <Card key={`${g.order.id}:${g.sellerId}`} className="rounded-3xl shadow-sm">
              <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg text-[var(--brand-green-deep)]">{g.storeName}</p>
                    <p className="text-xs text-muted-foreground">
                      Order {g.order.id.slice(0, 8)}… · {new Date(g.order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="font-semibold">
                    ₦{g.items.reduce((sum, it) => sum + it.price_at_purchase * it.quantity, 0).toLocaleString()}
                  </p>
                </div>

                <ul className="divide-y divide-border rounded-2xl border border-border text-sm">
                  {g.items.map((it) => (
                    <li key={it.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="min-w-0 truncate">{it.product_name} <span className="text-muted-foreground">× {it.quantity}</span></span>
                      <span className="font-medium">₦{(it.price_at_purchase * it.quantity).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>

                <DeliveryTimeline
                  delivery={g.delivery as Delivery | null}
                  events={g.events as DeliveryEvent[]}
                />

                {g.delivery && (
                  <ConfirmReceivedButton delivery={g.delivery as Delivery} onDone={() => void load()} />
                )}
                <div className="flex justify-end">
                  <ReportIssueButton orderId={g.order.id} />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </section>
    </PageShell>
  );
}
