import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Truck, Camera, CheckCircle2 } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PH_AREAS } from "@/lib/constants";
import { uploadProductImage } from "@/lib/cloudinary";
import { DeliveryBadge } from "@/components/delivery";
import {
  registerLogisticsCompany, myLogisticsCompany, acceptDeliveryJob,
  declineDeliveryJob, companyUpdateDelivery,
} from "@/lib/logistics.functions";

export const Route = createFileRoute("/logistics")({
  head: () => ({ meta: [{ title: "Logistics partners — JFT STORES" }, { name: "robots", content: "noindex" }] }),
  component: LogisticsPage,
});

type Data = Awaited<ReturnType<typeof myLogisticsCompany>>;

function LogisticsPage() {
  const load = useServerFn(myLogisticsCompany);
  const [data, setData] = useState<Data>(null);
  const [loading, setLoading] = useState(true);
  const refresh = () => load().then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  useEffect(() => { void refresh(); }, []); // eslint-disable-line
  if (loading) return <PageShell><div className="mx-auto max-w-3xl px-4 py-12">Loading…</div></PageShell>;
  return (
    <PageShell>
      <section className="mx-auto max-w-3xl px-4 py-8 pb-28 sm:px-6">
        <h1 className="font-serif text-3xl text-[var(--brand-green-deep)]">Logistics <em className="text-[var(--brand-orange)]">partners</em></h1>
        <p className="mt-1 text-sm text-muted-foreground">Deliver JFT orders in Port Harcourt. You set per-area fees, keep 90% of every fee, paid weekly after confirmed delivery.</p>
        {!data ? <RegisterForm onDone={refresh} /> : (
          <>
            <div className="mt-5 rounded-3xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg">{data.company.name}</p>
                <Badge className={data.company.approved ? "bg-[var(--brand-green)] text-white" : "bg-[var(--brand-orange)] text-white"}>
                  {data.company.approved ? "Approved" : "Pending admin approval"}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Areas: {data.company.areas?.join(", ")}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[["Earned", `₦${data.earnings.totalEarned.toLocaleString()}`],
                  ["Unpaid", `₦${data.earnings.unpaid.toLocaleString()}`],
                  ["Delivered", String(data.earnings.deliveredCount)]].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-[oklch(0.96_0.03_150)] p-3">
                    <p className="font-serif text-lg font-bold text-[var(--brand-green-deep)]">{v}</p>
                    <p className="text-[11px] text-muted-foreground">{k}</p>
                  </div>))}
              </div>
              {data.payouts.length > 0 && <p className="mt-3 text-xs text-muted-foreground">
                Payouts: {data.payouts.map((p) => `₦${Number(p.amount).toLocaleString()} (${p.status})`).join(" · ")}</p>}
            </div>
            <h2 className="mt-6 font-serif text-xl">Delivery jobs</h2>
            {data.jobs.length === 0
              ? <p className="mt-2 text-sm text-muted-foreground">No jobs yet{data.company.approved ? " — new paid orders in your areas appear here." : " — jobs appear after admin approval."}</p>
              : <div className="mt-3 space-y-3">{data.jobs.map((j) => (
                  <JobCard key={j.id} job={j} mine={j.company_id === data.company.id} onDone={refresh} />))}</div>}
            <details className="mt-6"><summary className="cursor-pointer text-sm font-semibold">Update areas & fees</summary>
              <RegisterForm initial={data} onDone={refresh} /></details>
          </>
        )}
      </section>
    </PageShell>
  );
}

function RegisterForm({ initial, onDone }: { initial?: NonNullable<Data>; onDone: () => void }) {
  const register = useServerFn(registerLogisticsCompany);
  const [name, setName] = useState(initial?.company.name ?? "");
  const [phone, setPhone] = useState(initial?.company.phone ?? "");
  const [fees, setFees] = useState<Record<string, string>>(
    Object.fromEntries((initial?.fees ?? []).map((f) => [f.area, String(f.fee)])));
  const [busy, setBusy] = useState(false);
  async function submit() {
    const chosen = Object.entries(fees).filter(([, v]) => v !== "" && Number(v) >= 0);
    if (!name.trim() || !phone.trim() || chosen.length === 0)
      return toast.error("Add company name, phone and at least one area fee");
    setBusy(true);
    try {
      const res = await register({ data: {
        name, phone, areas: chosen.map(([a]) => a as never),
        fees: chosen.map(([area, fee]) => ({ area: area as never, fee: Number(fee) })),
      } });
      toast.success(res.pendingApproval ? "Registered — waiting for admin approval" : "Saved");
      onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not register"); }
    finally { setBusy(false); }
  }
  return (
    <div className="mt-5 space-y-4 rounded-3xl border border-border bg-card p-5">
      <div><Label>Company name</Label><Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 h-12 rounded-full px-4" placeholder="e.g. Swift PH Logistics" /></div>
      <div><Label>Phone / WhatsApp</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 h-12 rounded-full px-4" placeholder="+234…" /></div>
      <div>
        <Label>Your fee per area (₦) — leave blank where you don't deliver</Label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PH_AREAS.map((a) => (
            <label key={a} className="flex items-center justify-between gap-2 rounded-full border border-border px-3 py-1.5 text-sm">
              <span className="truncate">{a}</span>
              <input inputMode="numeric" value={fees[a] ?? ""} placeholder="—"
                onChange={(e) => setFees((f) => ({ ...f, [a]: e.target.value.replace(/[^\d]/g, "") }))}
                className="w-20 bg-transparent text-right font-semibold outline-none" />
            </label>))}
        </div>
      </div>
      <Button disabled={busy} onClick={submit} className="h-12 w-full rounded-full bg-[var(--brand-green)] font-semibold text-white">
        {busy ? "Saving…" : initial ? "Save areas & fees" : "Register logistics company"}
      </Button>
    </div>
  );
}

function JobCard({ job, mine, onDone }: { job: NonNullable<Data>["jobs"][number]; mine: boolean; onDone: () => void }) {
  const accept = useServerFn(acceptDeliveryJob);
  const decline = useServerFn(declineDeliveryJob);
  const update = useServerFn(companyUpdateDelivery);
  const fileRef = useRef<HTMLInputElement>(null);
  const [riderName, setRiderName] = useState(job.rider_name ?? "");
  const [riderPhone, setRiderPhone] = useState(job.rider_phone ?? "");
  const [code, setCode] = useState("");
  const [proof, setProof] = useState(job.proof_photo_url ?? "");
  const [busy, setBusy] = useState(false);
  const store = (job.sellers as unknown as { business_name: string } | null)?.business_name;
  async function act(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    try { await fn(); toast.success(msg); onDone(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  }
  const next = job.status === "accepted" ? "picked_up"
    : job.status === "picked_up" ? "out_for_delivery"
    : job.status === "out_for_delivery" ? "delivered" : null;
  return (
    <div className="rounded-3xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold"><Truck className="h-4 w-4 text-[var(--brand-orange)]" />
          {job.area ?? "Port Harcourt"} · ₦{Number(job.delivery_fee ?? 0).toLocaleString()}
          <span className="text-xs font-normal text-muted-foreground">(you earn ₦{Number(job.company_earning ?? 0).toLocaleString()})</span></p>
        <DeliveryBadge status={job.status} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Pickup: {store ?? "Store"} · Deliver to: {job.delivery_address ?? "—"}
        {job.customer_phone && <> · <a className="font-semibold text-[var(--brand-green)]" href={`tel:${job.customer_phone}`}>{job.customer_phone}</a></>}
        <span className="block font-mono text-xs">Tracking {job.tracking_code}</span>
      </p>
      {job.status === "pending" && (
        <div className="mt-3 flex gap-2">
          <Button disabled={busy} onClick={() => act(() => accept({ data: { deliveryId: job.id } }), "Job accepted")}
            className="flex-1 rounded-full bg-[var(--brand-green)] font-semibold text-white">Accept job</Button>
          <Button disabled={busy} variant="outline" onClick={() => act(() => decline({ data: { deliveryId: job.id } }), "Declined")}
            className="rounded-full">Decline</Button>
        </div>)}
      {mine && next && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input value={riderName} onChange={(e) => setRiderName(e.target.value)} placeholder="Rider name" className="rounded-full" />
            <Input value={riderPhone} onChange={(e) => setRiderPhone(e.target.value)} placeholder="Rider phone" className="rounded-full" />
          </div>
          {next === "delivered" && (
            <div className="flex flex-wrap items-center gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Buyer delivery code"
                className="w-44 rounded-full font-mono tracking-widest" inputMode="numeric" />
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) setProof(await uploadProductImage(f)); }} />
              <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => fileRef.current?.click()}>
                <Camera className="mr-1 h-3.5 w-3.5" />{proof ? "Proof added ✓" : "Proof photo"}</Button>
            </div>)}
          <Button disabled={busy} className="w-full rounded-full bg-[var(--brand-orange)] font-semibold text-white"
            onClick={() => act(() => update({ data: {
              deliveryId: job.id, status: next,
              riderName: riderName || undefined, riderPhone: riderPhone || undefined,
              confirmationCode: code || undefined, proofPhotoUrl: proof || undefined,
            } }), "Updated — buyer notified")}>
            {next === "picked_up" ? "Picked up from store"
              : next === "out_for_delivery" ? "Out for delivery"
              : <><CheckCircle2 className="mr-1 h-4 w-4" /> Complete delivery (code + proof)</>}
          </Button>
        </div>)}
    </div>
  );
}
