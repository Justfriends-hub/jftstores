// Logistics COMPANY system (phase 3, Mark approved 14 Dec 2026):
// many companies register, admin approves, per-area PH fees, buyer pays
// delivery at checkout, JFT 10% / company 90%, weekly payout records.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PH_AREAS } from "@/lib/constants";

const uuid = z.string().uuid();
const areaEnum = z.enum(PH_AREAS);
export const COMMISSION_RATE = 0.1;
const clean = (s: string, max = 300) =>
  s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function notify(userId: string | null, title: string, body: string, url: string) {
  if (!userId) return;
  try {
    const sb = await admin();
    await sb.from("notifications").insert({ user_id: userId, title, body, url, type: "delivery" });
    const { sendPushToUsers } = await import("./push.server");
    await sendPushToUsers([userId], { title, body, url });
  } catch (e) { console.error("logistics notify failed", e); }
}
async function myCompany(userId: string) {
  const sb = await admin();
  const { data } = await sb.from("logistics_companies").select("*").eq("user_id", userId).maybeSingle();
  return data;
}
async function requireAdmin(ctx: { supabase: never; userId: string }) {
  const sb = ctx.supabase as unknown as { rpc: (f: string, a: object) => Promise<{ data: unknown }> };
  const { data } = await sb.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

/** Checkout quotes: approved companies covering area, cheapest first. */
export const deliveryQuotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ area: areaEnum }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const { data: fees } = await sb.from("logistics_fees")
      .select("company_id, area, fee, logistics_companies(id, name, approved, active)")
      .eq("area", data.area).order("fee", { ascending: true });
    return (fees ?? [])
      .filter((f) => {
        const c = f.logistics_companies as unknown as { approved: boolean; active: boolean } | null;
        return c?.approved && c?.active;
      })
      .map((f) => ({
        companyId: f.company_id,
        companyName: (f.logistics_companies as unknown as { name: string }).name,
        area: f.area, fee: Number(f.fee),
      }));
  });

export const registerLogisticsCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(4).max(30),
    areas: z.array(areaEnum).min(1),
    fees: z.array(z.object({ area: areaEnum, fee: z.number().min(0).max(100000) })).min(1),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = await admin();
    const existing = await myCompany(context.userId);
    const row = {
      user_id: context.userId, name: clean(data.name, 120), phone: clean(data.phone, 30),
      areas: data.areas, updated_at: new Date().toISOString(),
    };
    const { data: company, error } = existing
      ? await sb.from("logistics_companies").update(row).eq("id", existing.id).select("*").single()
      : await sb.from("logistics_companies").insert({ ...row, approved: false }).select("*").single();
    if (error || !company) throw new Error(error?.message ?? "Could not register company");
    await sb.from("logistics_fees").delete().eq("company_id", company.id);
    const { error: fErr } = await sb.from("logistics_fees").insert(
      data.fees.map((f) => ({ company_id: company.id, area: f.area, fee: f.fee })));
    if (fErr) throw new Error(fErr.message);
    return { company, pendingApproval: !company.approved };
  });

export const myLogisticsCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const company = await myCompany(context.userId);
    if (!company) return null;
    const sb = await admin();
    const [{ data: fees }, { data: jobs }, { data: payouts }] = await Promise.all([
      sb.from("logistics_fees").select("*").eq("company_id", company.id),
      sb.from("deliveries")
        .select("*, orders(customer_name, total_amount), sellers(business_name)")
        .or(`company_id.eq.${company.id},and(company_id.is.null,status.eq.pending)`)
        .order("created_at", { ascending: false }).limit(100),
      sb.from("logistics_payouts").select("*").eq("company_id", company.id)
        .order("created_at", { ascending: false }),
    ]);
    const visibleJobs = (jobs ?? []).filter((j) =>
      j.company_id === company.id ||
      (company.approved && j.area && company.areas?.includes(j.area) &&
        !(j.declined_company_ids ?? []).includes(company.id)));
    const delivered = visibleJobs.filter((j) => j.status === "delivered" && j.company_id === company.id);
    return {
      company, fees: fees ?? [], jobs: visibleJobs, payouts: payouts ?? [],
      earnings: {
        totalEarned: delivered.reduce((s, j) => s + Number(j.company_earning ?? 0), 0),
        unpaid: delivered.filter((j) => !j.payout_id)
          .reduce((s, j) => s + Number(j.company_earning ?? 0), 0),
        deliveredCount: delivered.length,
      },
    };
  });

/** First accept wins: atomic claim on a pending job. */
export const acceptDeliveryJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ deliveryId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const company = await myCompany(context.userId);
    if (!company?.approved || !company.active) throw new Error("Your company is not approved yet");
    const sb = await admin();
    const { data: claimed, error } = await sb.from("deliveries")
      .update({ company_id: company.id, status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", data.deliveryId).eq("status", "pending")
      .or(`company_id.is.null,company_id.eq.${company.id}`)
      .select("*, orders(customer_id), sellers(user_id, business_name)").maybeSingle();
    if (error) throw new Error(error.message);
    if (!claimed) throw new Error("Another company already took this job");
    await sb.from("delivery_events").insert({
      delivery_id: claimed.id, status: "accepted",
      note: `${company.name} accepted this delivery`, created_by: context.userId,
    });
    const buyer = (claimed.orders as unknown as { customer_id: string } | null)?.customer_id;
    const seller = claimed.sellers as unknown as { user_id: string } | null;
    await notify(buyer ?? null, "Logistics company assigned",
      `${company.name} will deliver your order · Tracking ${claimed.tracking_code}`, "/orders");
    await notify(seller?.user_id ?? null, "Delivery accepted",
      `${company.name} accepted pickup · Tracking ${claimed.tracking_code}`, "/dashboard?tab=orders");
    return { ok: true };
  });

export const declineDeliveryJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ deliveryId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const company = await myCompany(context.userId);
    if (!company) throw new Error("No logistics company");
    const sb = await admin();
    const { data: d } = await sb.from("deliveries").select("*").eq("id", data.deliveryId).maybeSingle();
    if (!d || d.status !== "pending") throw new Error("Job is no longer pending");
    const declined = Array.from(new Set([...(d.declined_company_ids ?? []), company.id]));
    await sb.from("deliveries").update({
      declined_company_ids: declined,
      company_id: d.company_id === company.id ? null : d.company_id,
      updated_at: new Date().toISOString(),
    }).eq("id", d.id);
    return { ok: true };
  });

const FLOW = ["accepted", "picked_up", "out_for_delivery", "delivered"] as const;
export const companyUpdateDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({
    deliveryId: uuid,
    status: z.enum([...FLOW, "failed", "cancelled"]),
    riderName: z.string().max(80).optional(),
    riderPhone: z.string().max(30).optional(),
    note: z.string().max(500).optional(),
    proofPhotoUrl: z.string().url().max(1000).optional(),
    confirmationCode: z.string().max(12).optional(),
    receivedBy: z.string().max(120).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const company = await myCompany(context.userId);
    if (!company?.approved) throw new Error("Your company is not approved yet");
    const sb = await admin();
    const { data: d } = await sb.from("deliveries")
      .select("*, orders(customer_id), sellers(user_id)")
      .eq("id", data.deliveryId).eq("company_id", company.id).maybeSingle();
    if (!d) throw new Error("Job not found for your company");
    const rank = (s: string) => (FLOW as readonly string[]).indexOf(s);
    if (rank(data.status) >= 0 && rank(d.status) >= 0 && rank(data.status) < rank(d.status))
      throw new Error("Status cannot move backwards");
    if (data.status === "delivered") {
      if (!data.confirmationCode || clean(data.confirmationCode, 12) !== d.confirmation_code)
        throw new Error("Enter the buyer's delivery code to complete delivery");
      if (!data.proofPhotoUrl && !d.proof_photo_url)
        throw new Error("Add a proof-of-delivery photo to complete delivery");
    }
    const now = new Date().toISOString();
    const { error } = await sb.from("deliveries").update({
      status: data.status, updated_at: now,
      ...(data.riderName ? { rider_name: clean(data.riderName, 80) } : {}),
      ...(data.riderPhone ? { rider_phone: clean(data.riderPhone, 30) } : {}),
      ...(data.proofPhotoUrl ? { proof_photo_url: data.proofPhotoUrl } : {}),
      ...(data.receivedBy ? { received_by: clean(data.receivedBy, 120) } : {}),
      ...(data.status === "delivered"
        ? { delivered_at: d.delivered_at ?? now, buyer_confirmed_at: d.buyer_confirmed_at ?? now } : {}),
    }).eq("id", d.id);
    if (error) throw new Error(error.message);
    await sb.from("delivery_events").insert({
      delivery_id: d.id, status: data.status,
      note: data.note ? clean(data.note, 500) : null, created_by: context.userId,
    });
    const buyer = (d.orders as unknown as { customer_id: string } | null)?.customer_id;
    await notify(buyer ?? null, "Delivery update",
      `${data.status.replace(/_/g, " ")} · Tracking ${d.tracking_code}`, "/orders");
    return { ok: true };
  });

// ---- Admin ----
export const adminLogistics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context as never);
    const sb = await admin();
    const [{ data: companies }, { data: deliveries }, { data: payouts }] = await Promise.all([
      sb.from("logistics_companies").select("*, logistics_fees(area, fee)").order("created_at", { ascending: false }),
      sb.from("deliveries").select("*, logistics_companies(name), sellers(business_name), orders(customer_name)")
        .order("created_at", { ascending: false }).limit(200),
      sb.from("logistics_payouts").select("*, logistics_companies(name)")
        .order("created_at", { ascending: false }),
    ]);
    return { companies: companies ?? [], deliveries: deliveries ?? [], payouts: payouts ?? [] };
  });

export const adminApproveCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ companyId: uuid, approved: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as never);
    const sb = await admin();
    const { data: c, error } = await sb.from("logistics_companies")
      .update({ approved: data.approved, updated_at: new Date().toISOString() })
      .eq("id", data.companyId).select("*").single();
    if (error) throw new Error(error.message);
    await notify(c.user_id, data.approved ? "Logistics company approved" : "Logistics approval removed",
      data.approved ? "You can now accept delivery jobs on JFT Stores." : "Contact JFT admin.",
      "/logistics");
    return { ok: true };
  });

/** Weekly payout records: bundle each company's unpaid delivered earnings. */
export const adminGeneratePayouts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context as never);
    const sb = await admin();
    const { data: unpaid } = await sb.from("deliveries")
      .select("id, company_id, company_earning")
      .eq("status", "delivered").is("payout_id", null).not("company_id", "is", null);
    const byCompany = new Map<string, { ids: string[]; amount: number }>();
    for (const d of unpaid ?? []) {
      const g = byCompany.get(d.company_id) ?? { ids: [], amount: 0 };
      g.ids.push(d.id); g.amount += Number(d.company_earning ?? 0);
      byCompany.set(d.company_id, g);
    }
    const end = new Date(); const start = new Date(end.getTime() - 7 * 864e5);
    let created = 0;
    for (const [companyId, g] of byCompany) {
      if (g.amount <= 0) continue;
      const { data: payout, error } = await sb.from("logistics_payouts").insert({
        company_id: companyId, amount: g.amount,
        period_start: start.toISOString().slice(0, 10),
        period_end: end.toISOString().slice(0, 10), status: "pending",
      }).select("id").single();
      if (error || !payout) throw new Error(error?.message ?? "Payout failed");
      await sb.from("deliveries").update({ payout_id: payout.id }).in("id", g.ids);
      created++;
    }
    return { ok: true, created };
  });

export const adminMarkPayoutPaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ payoutId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as never);
    const sb = await admin();
    await sb.from("logistics_payouts")
      .update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", data.payoutId);
    return { ok: true };
  });
