import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DeliveryBadge } from "@/components/delivery";
import {
  adminLogistics, adminApproveCompany, adminGeneratePayouts, adminMarkPayoutPaid,
} from "@/lib/logistics.functions";

export const Route = createFileRoute("/admin/logistics")({
  component: AdminLogistics,
});

type Data = Awaited<ReturnType<typeof adminLogistics>>;

function AdminLogistics() {
  const load = useServerFn(adminLogistics);
  const approve = useServerFn(adminApproveCompany);
  const generate = useServerFn(adminGeneratePayouts);
  const markPaid = useServerFn(adminMarkPayoutPaid);
  const [data, setData] = useState<Data | null>(null);
  const refresh = () => load().then(setData).catch((e) => toast.error(e.message));
  useEffect(() => { void refresh(); }, []); // eslint-disable-line
  if (!data) return <div className="p-6">Loading…</div>;
  const commission = data.deliveries.filter((d) => d.status === "delivered")
    .reduce((s, d) => s + Number(d.commission ?? 0), 0);
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="font-serif text-2xl">Logistics companies</h1>
        <p className="text-sm text-muted-foreground">
          JFT commission earned (10%): ₦{commission.toLocaleString()} · Payouts are records only — pay companies outside the app, then mark paid.</p>
      </div>
      <section className="space-y-2">
        {data.companies.length === 0 && <p className="text-sm text-muted-foreground">No companies registered yet.</p>}
        {data.companies.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4">
            <div>
              <p className="font-semibold">{c.name} <Badge className={c.approved ? "bg-[var(--brand-green)] text-white" : "bg-[var(--brand-orange)] text-white"}>
                {c.approved ? "Approved" : "Pending"}</Badge></p>
              <p className="text-xs text-muted-foreground">{c.phone} · {c.areas?.join(", ")}</p>
              <p className="text-xs text-muted-foreground">
                {(c.logistics_fees as unknown as { area: string; fee: number }[] | null)
                  ?.map((f) => `${f.area} ₦${Number(f.fee).toLocaleString()}`).join(" · ")}</p>
            </div>
            <Button size="sm" className="rounded-full" variant={c.approved ? "outline" : "default"}
              onClick={async () => { await approve({ data: { companyId: c.id, approved: !c.approved } }); refresh(); }}>
              {c.approved ? "Remove approval" : "Approve"}</Button>
          </div>))}
      </section>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl">Weekly payouts</h2>
          <Button size="sm" className="rounded-full" onClick={async () => {
            const r = await generate(); toast.success(`${r.created} payout record(s) created`); refresh();
          }}>Generate weekly payouts</Button>
        </div>
        <div className="mt-2 space-y-2">
          {data.payouts.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-sm">
              <span>{(p.logistics_companies as unknown as { name: string } | null)?.name} · ₦{Number(p.amount).toLocaleString()}
                <span className="text-muted-foreground"> · {p.period_start} → {p.period_end} · {p.status}</span></span>
              {p.status === "pending" && <Button size="sm" variant="outline" className="rounded-full"
                onClick={async () => { await markPaid({ data: { payoutId: p.id } }); refresh(); }}>Mark paid</Button>}
            </div>))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-xl">Deliveries</h2>
        <div className="mt-2 space-y-2">
          {data.deliveries.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-sm">
              <span><span className="font-mono text-xs">{d.tracking_code}</span> · {d.area ?? "PH"} ·
                {(d.logistics_companies as unknown as { name: string } | null)?.name ?? " unassigned"} ·
                fee ₦{Number(d.delivery_fee ?? 0).toLocaleString()} (JFT ₦{Number(d.commission ?? 0).toLocaleString()})</span>
              <DeliveryBadge status={d.status} />
            </div>))}
        </div>
      </section>
    </div>
  );
}
