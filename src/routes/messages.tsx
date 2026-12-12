import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PageShell } from "@/components/site-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { listMyConversationsForCustomer } from "@/lib/chat.functions";
import { ChatDrawer } from "@/components/chat/chat-drawer";
import { useUnreadMessages } from "@/lib/use-unread";
import { UnreadBadge } from "@/components/unread-badge";
import { ConversationRowActions } from "@/components/chat/conversation-row-actions";
import { ConversationFilters, type ConversationFilter } from "@/components/chat/conversation-filters";

export const Route = createFileRoute("/messages")({
  head: () => ({
    meta: [
      { title: "Messages — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Your conversations and price negotiations with sellers on JFT STORES — MARKETPLACE." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Messages — JFT STORES — MARKETPLACE" },
      { property: "og:description", content: "Your conversations and price negotiations with sellers on JFT STORES — MARKETPLACE." },
    ],
  }),
  component: MessagesPage,
});

type Conv = {
  id: string;
  seller_id: string;
  status: string;
  last_message_at: string | null;
  sellers: { business_name: string; logo_url: string | null; slug: string } | null;
};

function MessagesPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const list = useServerFn(listMyConversationsForCustomer);
  const [rows, setRows] = useState<Conv[]>([]);
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { byConversation, customerTotal, refresh: refreshUnread } = useUnreadMessages();
  const [filter, setFilter] = useState<ConversationFilter>("all");

  const refreshList = async () => {
    try { const data = await list(); setRows(data as unknown as Conv[]); }
    finally { setReady(true); }
  };

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/login", replace: true }); return; }
    void refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, navigate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) setOpenId(c);
  }, []);

  if (loading || !ready) {
    return <PageShell><div className="mx-auto max-w-3xl px-4 py-12">Loading…</div></PageShell>;
  }

  const counts = rows.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});
  const visible = filter === "all" ? rows : rows.filter((c) => c.status === filter);

  return (
    <PageShell>
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-[28px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">Your <em className="text-[var(--brand-orange)]">messages</em></h1>
          <UnreadBadge count={customerTotal} />
        </div>
        <ConversationFilters value={filter} onChange={setFilter} counts={counts} />
        {visible.length === 0 ? (
          <Card className="rounded-3xl border-dashed shadow-sm"><CardContent className="p-8 text-center text-sm text-muted-foreground">No conversations in this view. Message a seller from any store page to start one.</CardContent></Card>
        ) : (
          <ul className="space-y-3">
            {visible.map((c, ci) => {
              const unread = byConversation[c.id] ?? 0;
              return (
                <li key={c.id} className={`rounded-3xl border border-border bg-card px-4 py-3 shadow-sm ${unread ? "ring-1 ring-[var(--brand-orange)]/50" : ""}`}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => { setOpenId(c.id); setTimeout(() => { void refreshUnread(); }, 400); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { setOpenId(c.id); setTimeout(() => { void refreshUnread(); }, 400); } }}
                    className="flex w-full items-center gap-3 text-left cursor-pointer"
                  >
                    <div
                      className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl text-white"
                      style={{ background: ci % 2 === 0 ? "linear-gradient(135deg, var(--brand-green-deep), var(--brand-green))" : "linear-gradient(135deg, oklch(0.58 0.16 45), var(--brand-orange))" }}
                    >
                      {c.sellers?.logo_url
                        ? <img src={c.sellers.logo_url} alt="" className="h-full w-full object-cover" />
                        : <span className="font-serif text-base font-bold">{c.sellers?.business_name?.[0] ?? "?"}</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`truncate ${unread ? "font-semibold" : "font-medium"}`}>{c.sellers?.business_name ?? "Store"}</span>
                        <Badge className={`capitalize text-[10px] ${c.status === "price_agreed" ? "bg-[var(--brand-green)] text-white" : c.status === "negotiating" ? "bg-[var(--brand-orange)] text-white" : "bg-[oklch(0.95_0.03_150)] text-[var(--brand-green-deep)]"}`}>{c.status.replace("_", " ")}</Badge>
                        <UnreadBadge count={unread} />
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {c.last_message_at ? new Date(c.last_message_at).toLocaleString() : ""}
                      </div>
                    </div>
                  </div>
                  <ConversationRowActions
                    conversationId={c.id}
                    status={c.status as "active" | "negotiating" | "price_agreed" | "resolved" | "closed"}
                    onChanged={() => { void refreshList(); void refreshUnread(); }}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {openId && <ChatDrawer conversationId={openId} onClose={() => { setOpenId(null); void refreshUnread(); }} />}
    </PageShell>
  );
}
