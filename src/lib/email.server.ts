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
  if (n.subject.startsWith("Welcome to")) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#122e20;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%">
<tr><td align="center" background="https://jftstores.shop/hero.jpg" style="background:#14532d url('https://jftstores.shop/hero.jpg') center/cover;padding:44px 24px 52px">
<img src="https://jftstores.shop/logo-email.png" width="96" height="96" alt="JFT Stores" style="border-radius:22px;background:#fff">
<div style="color:#ffffff;font-size:40px;font-weight:800;letter-spacing:1px;margin-top:16px;text-shadow:0 2px 12px rgba(0,0,0,.45)">JFT STORES</div>
<div style="color:#fbbf24;font-size:14px;font-weight:700;letter-spacing:2px;margin-top:8px">NEGOTIATE &bull; PAY PROTECTED &bull; 5% BACK</div>
<div style="color:#e7f5ea;font-size:16px;margin-top:10px">Many stores, one cart — shop small, live warm.</div>
</td></tr>
<tr><td style="padding:0 28px"><table width="100%" cellpadding="0" cellspacing="0" style="background:#fffcf6;border-radius:28px;margin-top:-24px"><tr><td style="padding:40px 44px">
<div style="color:#8a7f6a;font-size:17px">Welcome home,</div>
<h1 style="color:#122e20;font-size:40px;margin:4px 0 10px">Store Owner.</h1>
<div style="width:72px;height:6px;background:#ea580c;border-radius:3px;margin-bottom:22px"></div>
<p style="color:#465046;font-size:17px;line-height:1.65;margin:0 0 22px">You did not just open a shop. You joined the first wave of a Nigerian marketplace built for independent sellers — where buyers negotiate the price, pay protected through JFT, and earn 5% back.</p>
<div align="center" style="background:#14532d;color:#fff;font-weight:800;letter-spacing:1px;padding:18px;border-radius:16px;margin-bottom:28px">BUYER LAUNCH &bull; 20 DECEMBER 2026</div>
<table width="100%" cellpadding="0" cellspacing="0">
<tr><td width="64" valign="top"><div style="width:52px;height:52px;border-radius:50%;background:#ea580c;color:#fff;font-weight:800;text-align:center;line-height:52px">01</div></td><td style="padding-bottom:20px"><b style="color:#122e20;font-size:19px">Make it yours</b><br><span style="color:#8a8a7a">Profile, cover photo and theme</span></td></tr>
<tr><td width="64" valign="top"><div style="width:52px;height:52px;border-radius:50%;background:#ea580c;color:#fff;font-weight:800;text-align:center;line-height:52px">02</div></td><td style="padding-bottom:20px"><b style="color:#122e20;font-size:19px">Stock your shelves</b><br><span style="color:#8a8a7a">Clear photos, honest prices</span></td></tr>
<tr><td width="64" valign="top"><div style="width:52px;height:52px;border-radius:50%;background:#ea580c;color:#fff;font-weight:800;text-align:center;line-height:52px">03</div></td><td style="padding-bottom:26px"><b style="color:#122e20;font-size:19px">Share your link</b><br><span style="color:#8a8a7a">Status, TikTok, Instagram, WhatsApp</span></td></tr>
</table>
<a href="https://jftstores.shop/dashboard" style="display:block;text-align:center;background:#ea580c;color:#fff;text-decoration:none;font-weight:800;letter-spacing:1px;padding:20px;border-radius:999px">OPEN MY SHOP DASHBOARD &rarr;</a>
</td></tr></table></td></tr>
<tr><td align="center" style="padding:26px;color:#9db8a6;font-size:14px">Delivery by you. Payment protected by JFT.<br><a href="mailto:support@jftstores.shop" style="color:#fbbf24;font-weight:700;text-decoration:none">support@jftstores.shop</a> &bull; <a href="https://jftstores.shop" style="color:#fbbf24;font-weight:700;text-decoration:none">jftstores.shop</a></td></tr>
</table></td></tr></table></body></html>
`;
    return { html, text: n.body + "\n\nOpen your dashboard: https://jftstores.shop/dashboard" };
  }
  const link = n.url ? (n.url.startsWith("http") ? n.url : `${SITE}${n.url}`) : SITE;
  const html = `<!doctype html>
<html><body style="margin:0;background:#122e20;font-family:Arial,Helvetica,sans-serif;color:#1c2b21">
<div style="max-width:520px;margin:0 auto;padding:24px 16px">
  <div style="background:#14532d url(https://jftstores.shop/hero.jpg) center/cover;border-radius:20px 20px 0 0;padding:28px 24px;text-align:center">
    <img src="https://jftstores.shop/logo-email.png" width="64" height="64" alt="JFT Stores" style="border-radius:16px;background:#fff">
    <div style="color:#fff;font-size:28px;font-weight:800;letter-spacing:1px;margin-top:10px;text-shadow:0 2px 10px rgba(0,0,0,.5)">JFT STORES</div>
    <div style="color:#fbbf24;font-size:12px;font-weight:700;letter-spacing:1px;margin-top:4px">NEGOTIATE &bull; PAY PROTECTED &bull; 5% BACK</div>
  </div>
  <div style="background:#fffcf6;border-radius:0 0 20px 20px;padding:28px">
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
