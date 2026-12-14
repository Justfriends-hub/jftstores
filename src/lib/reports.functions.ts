// Server functions for buyer protection / report an issue.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uuid = z.string().uuid();
const reasonEnum = z.enum(["not_delivered", "wrong_item", "damaged", "scam", "abusive", "other"]);

function clean(s: string, max = 2000) {
  return s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
}

async function assertAdmin(userId: string, sb: { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown }> }) {
  const { data: isAdmin } = await sb.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const reportIssue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      conversationId: uuid.optional(),
      orderId: uuid.optional(),
      reason: reasonEnum,
      details: z.string().max(2000).optional(),
    }).refine((v) => v.conversationId || v.orderId, { message: "Conversation or order required" }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    let sellerId: string | null = null;

    if (data.conversationId) {
      const { data: conv } = await sb
        .from("conversations")
        .select("id, customer_id, seller_id, sellers(user_id)")
        .eq("id", data.conversationId)
        .maybeSingle();
      if (!conv) throw new Error("Chat not found");
      const sellerUser = (conv.sellers as unknown as { user_id: string } | null)?.user_id;
      if (conv.customer_id !== context.userId && sellerUser !== context.userId) {
        throw new Error("Only people in this chat can report it");
      }
      sellerId = conv.seller_id;
    }

    if (data.orderId) {
      const { data: order } = await sb
        .from("orders")
        .select("id, customer_id")
        .eq("id", data.orderId)
        .maybeSingle();
      const { data: items } = await sb
        .from("order_items")
        .select("seller_id, sellers(user_id)")
        .eq("order_id", data.orderId);
      const sellerUsers = (items ?? []).map(
        (i) => (i.sellers as unknown as { user_id: string } | null)?.user_id,
      );
      const isParty = order?.customer_id === context.userId || sellerUsers.includes(context.userId);
      if (!order || !isParty) throw new Error("Only people on this order can report it");
      sellerId = sellerId ?? items?.[0]?.seller_id ?? null;
    }

    const { data: report, error } = await sb
      .from("reports")
      .insert({
        reporter_id: context.userId,
        conversation_id: data.conversationId ?? null,
        order_id: data.orderId ?? null,
        seller_id: sellerId,
        reason: data.reason,
        details: data.details ? clean(data.details) : null,
        status: "open",
      })
      .select("id")
      .single();
    if (error || !report) throw new Error(error?.message ?? "Could not send report");

    if (data.conversationId) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.from("conversations").update({ flagged: true }).eq("id", data.conversationId);
    }
    return { ok: true, reportId: report.id };
  });

export const myReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("reports")
      .select("id, conversation_id, order_id, reason, details, status, created_at")
      .eq("reporter_id", context.userId)
      .order("created_at", { ascending: false });
    return data ?? [];
  });

export const adminListReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId, context.supabase as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("reports")
      .select("id, reporter_id, conversation_id, order_id, seller_id, reason, details, status, admin_note, created_at, sellers(business_name, slug)")
      .order("created_at", { ascending: false })
      .limit(200);
    return data ?? [];
  });

export const adminUpdateReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      reportId: uuid,
      status: z.enum(["open", "reviewing", "resolved", "dismissed"]),
      adminNote: z.string().max(2000).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId, context.supabase as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: before } = await supabaseAdmin
      .from("reports")
      .select("reporter_id, status")
      .eq("id", data.reportId)
      .maybeSingle();
    const { error } = await supabaseAdmin
      .from("reports")
      .update({ status: data.status, admin_note: data.adminNote ? clean(data.adminNote) : null, updated_at: new Date().toISOString() })
      .eq("id", data.reportId);
    if (error) throw new Error(error.message);
    // Tell the reporter (bell + email mirror). Best-effort, only on change.
    if (before?.reporter_id && before.status !== data.status && data.status !== "open") {
      await supabaseAdmin
        .from("notifications")
        .insert({
          user_id: before.reporter_id,
          title: `Your report is ${data.status}`,
          body:
            data.status === "resolved"
              ? "JFT Stores has resolved the issue you reported. Thank you for telling us."
              : data.status === "reviewing"
                ? "JFT Stores is reviewing the issue you reported. We will update you here."
                : "JFT Stores has closed the report you sent. If the problem continues, report it again from the chat or order.",
          url: "/account",
          type: "report",
        })
        .then(undefined, () => {});
    }
    await supabaseAdmin.from("admin_logs").insert({
      admin_id: context.userId,
      action: `report_${data.status}`,
      target_type: "report",
      target_id: data.reportId,
    });
    return { ok: true };
  });
