// Email notifications sender (server-only).
// Every in-app notification queues a row in email_outbox (DB trigger).
// This flushes the queue through Resend. Without RESEND_API_KEY the
// queue simply waits — nothing is lost, nothing crashes.
const SITE = "https://jftstores.shop";
const FROM = process.env.EMAIL_FROM || "JFT Stores <notifications@jftstores.shop>";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function renderNotificationEmail(n: {
  subject: string;
  body: string;
  url: string | null;
}) {
  const link = n.url ? (n.url.startsWith("http") ? n.url : `${SITE}${n.url}`) : SITE;
  const html = `<!doctype html>
<html><body style="margin:0;background:#faf6ef;font-family:Arial,Helvetica,sans-serif;color:#1c2b21">
<div style="max-width:520px;margin:0 auto;padding:24px 16px">
  <div style="background:#14532d;border-radius:16px 16px 0 0;padding:20px 24px">
    <div style="color:#fff;font-size:22px;font-weight:800">JFT Stores</div>
    <div style="color:#fbbf24;font-size:12px;font-weight:700;letter-spacing:1px;margin-top:4px">NEGOTIATE THE PRICE &bull; PAY PROTECTED</div>
  </div>
  <div style="background:#fff;border-radius:0 0 16px 16px;padding:24px">
    <h1 style="font-size:19px;margin:0 0 10px">${esc(n.subject)}</h1>
    <p style="font-size:15px;line-height:1.55;margin:0 0 20px;color:#374151">${esc(n.body)}</p>
    <a href="${link}" style="display:inline-block;background:#ea580c;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;font-size:15px">Open JFT Stores</a>
    <p style="font-size:13px;line-height:1.5;color:#6b7280;margin:24px 0 0">
      Negotiate the price with sellers, then pay protected on JFT Stores —
      and get <b>5% cashback credit on every single purchase</b> paid through the website.
    </p>
  </div>
  <p style="font-size:11px;color:#9ca3af;text-align:center;margin:16px 0 0">
    JFT Stores &bull; Port Harcourt, Nigeria &bull; <a href="${SITE}" style="color:#9ca3af">jftstores.shop</a><br>
    You get this because email notifications are on for your account.
    Turn them off anytime from the notification bell on JFT Stores.
  </p>
</div></body></html>`;
  const text = `${n.subject}\n\n${n.body}\n\nOpen: ${link}\n\nNegotiate the price, pay protected on JFT Stores — 5% cashback credit on every purchase paid through the website.\nTurn off email notifications from the notification bell on jftstores.shop`;
  return { html, text };
}

export async function flushEmailOutbox(limit = 50) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: true, sent: 0, queued: -1, note: "RESEND_API_KEY not set; emails stay queued" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: rows, error } = await supabaseAdmin
    .from("email_outbox" as never)
    .select("id, to_email, subject, body, url, attempts")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(error.message);
  let sent = 0;
  for (const row of (rows ?? []) as Array<Record<string, unknown>>) {
    const { html, text } = renderNotificationEmail({
      subject: String(row.subject),
      body: String(row.body),
      url: (row.url as string | null) ?? null,
    });
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: FROM, to: [row.to_email], subject: row.subject, html, text }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
      await supabaseAdmin.from("email_outbox" as never)
        .update({ status: "sent", sent_at: new Date().toISOString(), attempts: Number(row.attempts ?? 0) + 1 } as never)
        .eq("id", row.id as string);
      sent++;
    } catch (e) {
      const attempts = Number(row.attempts ?? 0) + 1;
      await supabaseAdmin.from("email_outbox" as never)
        .update({
          attempts,
          last_error: e instanceof Error ? e.message : String(e),
          status: attempts >= 5 ? "failed" : "queued",
        } as never)
        .eq("id", row.id as string);
    }
  }
  return { ok: true, sent, processed: (rows ?? []).length };
}
