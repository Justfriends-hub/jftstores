import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { adminListReports, adminUpdateReport } from "@/lib/reports.functions";
import { ChatDrawer } from "@/components/chat/chat-drawer";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Admin" },
      { name: "description", content: "Buyer protection reports on JFT Stores, with full conversation review." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminReportsPage,
});

type Row = {
  id: string;
  conversation_id: string | null;
  order_id: string | null;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  sellers: { business_name: string; slug: string } | null;
};

const STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;

function AdminReportsPage() {
  const list = useServerFn(adminListReports);
  const update = useServerFn(adminUpdateReport);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  async function refresh() {
    setLoading(true);
    try { setRows((await list()) as unknown as Row[]); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not load"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  async function setStatus(r: Row, status: (typeof STATUSES)[number]) {
    try {
      await update({ data: { reportId: r.id, status } });
      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update"); }
  }

  const filtered = rows.filter((r) => filter === "all" || r.status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl">
          <ShieldCheck className="h-6 w-6 text-[var(--brand-green)]" /> Reports
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Buyer protection reports. Open the full conversation to review — reports cannot be deleted.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {["all", ...STATUSES].map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="rounded-full capitalize">
            {f}
          </Button>
        ))}
      </div>
      {loading ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading…</CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">No reports.</CardContent></Card>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-background">
          {filtered.map((r) => (
            <li key={r.id} className="space-y-2 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium capitalize">{r.reason.replace("_", " ")}</span>
                <Badge variant={r.status === "open" ? "destructive" : "secondary"} className="capitalize">{r.status}</Badge>
                {r.sellers && <span className="text-muted-foreground">{r.sellers.business_name}</span>}
                <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span>
              </div>
              {r.details && <p className="text-muted-foreground">{r.details}</p>}
              <div className="flex flex-wrap gap-2">
                {r.conversation_id && (
                  <Button size="sm" variant="outline" onClick={() => setOpenId(r.conversation_id)}>
                    <Eye className="mr-1 h-3.5 w-3.5" /> Full conversation
                  </Button>
                )}
                {STATUSES.filter((s) => s !== r.status).map((s) => (
                  <Button key={s} size="sm" variant="ghost" onClick={() => setStatus(r, s)} className="capitalize">
                    Mark {s}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {openId && <ChatDrawer conversationId={openId} onClose={() => setOpenId(null)} readOnly />}
    </div>
  );
}
