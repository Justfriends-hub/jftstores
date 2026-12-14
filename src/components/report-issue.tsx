import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Flag, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { reportIssue } from "@/lib/reports.functions";

const REASONS = [
  { value: "not_delivered", label: "Not delivered" },
  { value: "wrong_item", label: "Wrong item" },
  { value: "damaged", label: "Damaged item" },
  { value: "scam", label: "Scam / fraud" },
  { value: "abusive", label: "Abusive behaviour" },
  { value: "other", label: "Other" },
] as const;

export function ReportIssueButton({
  conversationId, orderId, className = "",
}: {
  conversationId?: string; orderId?: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"]>("not_delivered");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const send = useServerFn(reportIssue);

  async function submit() {
    setSending(true);
    try {
      await send({ data: { conversationId, orderId, reason, details: details || undefined } });
      toast.success("Report sent. JFT admin will review the full chat.");
      setOpen(false);
      setDetails("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send report");
    } finally { setSending(false); }
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)} className={`rounded-full text-muted-foreground ${className}`}>
        <Flag className="mr-1 h-3.5 w-3.5" /> Report issue
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--brand-green)]" /> Report an issue
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              In-app deals are protected: JFT admin reviews the full conversation. Reports cannot be deleted.
            </p>
            <div>
              <Label>What happened?</Label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {REASONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setReason(r.value)}
                    className={`rounded-full border px-3 py-2 text-sm ${reason === r.value ? "border-[var(--brand-green)] bg-[oklch(0.95_0.03_150)] font-semibold" : "border-border"}`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Details (optional)</Label>
              <Textarea rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Tell us what happened…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={sending} className="rounded-full">
              {sending ? "Sending…" : "Send report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
