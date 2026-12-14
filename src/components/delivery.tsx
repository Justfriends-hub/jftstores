import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Package, Truck, MapPin, CheckCircle2, XCircle, Camera, ShieldCheck, KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { uploadProductImage, optimizedImageUrl } from "@/lib/cloudinary";
import {
  sellerUpdateDelivery, confirmReceived,
  type DeliveryStatus,
} from "@/lib/deliveries.functions";

export type Delivery = {
  id: string; order_id: string; seller_id: string; status: string;
  tracking_code: string; confirmation_code: string;
  proof_photo_url: string | null; received_by: string | null;
  buyer_confirmed_at: string | null; delivered_at: string | null;
  rider_name?: string | null; rider_phone?: string | null; delivery_fee?: number | null;
  created_at: string; updated_at: string;
};
export type DeliveryEvent = {
  id: string; delivery_id: string; status: string;
  note: string | null; created_at: string;
};

export const DELIVERY_STEPS = [
  { status: "pending", label: "Finding rider", icon: Package },
  { status: "accepted", label: "Company assigned", icon: Truck },
  { status: "picked_up", label: "Picked up", icon: Truck },
  { status: "out_for_delivery", label: "Out for delivery", icon: MapPin },
  { status: "delivered", label: "Delivered", icon: CheckCircle2 },
] as const;

export function deliveryStatusLabel(status: string) {
  return DELIVERY_STEPS.find((s) => s.status === status)?.label
    ?? (status === "failed" ? "Delivery failed"
      : status === "cancelled" ? "Delivery cancelled" : status);
}

export function DeliveryBadge({ status }: { status: string }) {
  const cls = status === "delivered"
    ? "bg-[var(--brand-green)] text-white"
    : status === "failed" || status === "cancelled"
      ? "bg-red-100 text-red-800"
      : status === "pending" || status === "preparing"
        ? "bg-[oklch(0.95_0.03_150)] text-[var(--brand-green-deep)]"
        : "bg-[var(--brand-orange)] text-white";
  return <Badge className={`capitalize ${cls}`}>{deliveryStatusLabel(status)}</Badge>;
}

/** Buyer-facing tracking timeline: steps, tracking code, history, proof. */
export function DeliveryTimeline({
  delivery, events = [],
}: { delivery: Delivery | null; events?: DeliveryEvent[] }) {
  const status = delivery?.status === "preparing" ? "pending" : delivery?.status === "shipped" ? "picked_up" : (delivery?.status ?? "pending");
  const stepIdx = DELIVERY_STEPS.findIndex((s) => s.status === status);
  const stopped = status === "failed" || status === "cancelled";
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <DeliveryBadge status={status} />
        {delivery && (
          <span className="font-mono text-xs text-muted-foreground">
            Tracking {delivery.tracking_code}
          </span>
        )}
      </div>

      {stopped ? (
        <p className="flex items-center gap-2 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-800">
          <XCircle className="h-4 w-4 shrink-0" />
          {status === "failed"
            ? "Delivery could not be completed. Message the store to arrange another try."
            : "This delivery was cancelled. Message the store if that is a surprise."}
        </p>
      ) : (
        <ol className="flex items-start">
          {DELIVERY_STEPS.map((step, i) => {
            const done = i < stepIdx || status === "delivered";
            const current = i === stepIdx && status !== "delivered";
            const Icon = step.icon;
            return (
              <li key={step.status} className="relative flex flex-1 flex-col items-center text-center">
                {i > 0 && (
                  <span className={`absolute left-[-50%] top-4 h-0.5 w-full ${i <= stepIdx ? "bg-[var(--brand-green)]" : "bg-border"}`} />
                )}
                <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full ring-2 ${
                  done || current
                    ? "bg-[var(--brand-green)] text-white ring-[var(--brand-green)]/30"
                    : "bg-card text-muted-foreground ring-border"
                } ${current ? "bg-[var(--brand-orange)] ring-[var(--brand-orange)]/30" : ""}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className={`mt-1.5 px-0.5 text-[11px] leading-tight ${done || current ? "font-semibold text-[var(--brand-green-deep)]" : "text-muted-foreground"}`}>
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {delivery && !delivery.buyer_confirmed_at && status !== "delivered" && !stopped && (
        <p className="flex items-center gap-2 rounded-2xl bg-[oklch(0.97_0.03_85)] px-3 py-2 text-sm">
          <KeyRound className="h-4 w-4 shrink-0 text-[var(--brand-orange)]" />
          <span>Your delivery code is <strong className="font-mono tracking-widest">{delivery.confirmation_code}</strong> — give it to the person handing you your item.</span>
        </p>
      )}

      {events.length > 0 && (
        <ul className="space-y-1.5 border-t border-border pt-3 text-sm">
          {[...events].reverse().map((e) => (
            <li key={e.id} className="flex gap-2">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--brand-orange)]" />
              <span className="min-w-0">
                <span className="font-medium">{deliveryStatusLabel(e.status)}</span>
                {e.note && <span className="text-muted-foreground"> — {e.note}</span>}
                <span className="block text-xs text-muted-foreground">
                  {new Date(e.created_at).toLocaleString()}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {delivery?.proof_photo_url && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-green-deep)]">
            <ShieldCheck className="h-3.5 w-3.5" /> Proof of delivery photo
            {delivery.received_by && <span className="font-normal text-muted-foreground">· received by {delivery.received_by}</span>}
          </p>
          <img
            src={optimizedImageUrl(delivery.proof_photo_url, 640)}
            alt="Proof of delivery"
            loading="lazy"
            className="max-h-56 w-full rounded-2xl object-cover"
          />
        </div>
      )}
      {delivery?.buyer_confirmed_at && (
        <p className="flex items-center gap-2 text-sm font-medium text-[var(--brand-green)]">
          <CheckCircle2 className="h-4 w-4" />
          You confirmed receipt on {new Date(delivery.buyer_confirmed_at).toLocaleString()}
        </p>
      )}
      {delivery?.rider_name && (
        <p className="text-sm text-muted-foreground">Rider: <strong className="text-foreground">{delivery.rider_name}</strong>{delivery.rider_phone && <> · <a className="font-semibold text-[var(--brand-green)]" href={`tel:${delivery.rider_phone}`}>{delivery.rider_phone}</a></>}</p>
      )}
      {delivery && (
        <p className="text-xs text-muted-foreground">
          Last update {new Date(delivery.updated_at).toLocaleString()}
        </p>
      )}
    </div>
  );
}

/** Buyer "I received it" proof button. */
export function ConfirmReceivedButton({
  delivery, onDone,
}: { delivery: Delivery; onDone?: () => void }) {
  const confirm = useServerFn(confirmReceived);
  const [busy, setBusy] = useState(false);
  if (delivery.buyer_confirmed_at || delivery.status === "cancelled") return null;
  return (
    <Button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await confirm({ data: { deliveryId: delivery.id } });
          toast.success("Thank you — receipt confirmed. Enjoy!");
          onDone?.();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Could not confirm");
        } finally { setBusy(false); }
      }}
      className="w-full rounded-full bg-[var(--brand-green)] font-semibold text-white hover:bg-[var(--brand-green-deep)]"
    >
      <CheckCircle2 className="mr-1.5 h-4 w-4" />
      {busy ? "Confirming…" : "I received it"}
    </Button>
  );
}

/** Seller control: set status, add note, proof photo, received-by, buyer code. */
export function SellerDeliveryControl({
  orderId, delivery, onSaved,
}: {
  orderId: string;
  delivery: Delivery | null;
  onSaved?: (d: Delivery) => void;
}) {
  const update = useServerFn(sellerUpdateDelivery);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<DeliveryStatus>(
    (delivery?.status as DeliveryStatus) ?? "preparing",
  );
  const [note, setNote] = useState("");
  const [receivedBy, setReceivedBy] = useState(delivery?.received_by ?? "");
  const [code, setCode] = useState("");
  const [riderName, setRiderName] = useState(delivery?.rider_name ?? "");
  const [riderPhone, setRiderPhone] = useState(delivery?.rider_phone ?? "");
  const [proofUrl, setProofUrl] = useState(delivery?.proof_photo_url ?? "");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const closed = !!delivery?.buyer_confirmed_at;

  async function onPhoto(file: File) {
    setUploading(true);
    try {
      setProofUrl(await uploadProductImage(file));
      toast.success("Proof photo uploaded — now save the update");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setUploading(false); }
  }

  async function save() {
    setBusy(true);
    try {
      const res = await update({
        data: {
          orderId, status,
          note: note || undefined,
          proofPhotoUrl: proofUrl || undefined,
          receivedBy: receivedBy || undefined,
          confirmationCode: code || undefined,
          riderName: riderName || undefined,
          riderPhone: riderPhone || undefined,
        },
      });
      toast.success(`Delivery updated: ${deliveryStatusLabel(status)}. Buyer notified.`);
      setNote(""); setCode("");
      onSaved?.(res.delivery as Delivery);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update delivery");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-[oklch(0.98_0.01_150)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-green-deep)]">
          <Truck className="h-4 w-4 text-[var(--brand-orange)]" /> Delivery tracking
        </p>
        {delivery
          ? <span className="flex items-center gap-2"><DeliveryBadge status={delivery.status} /><span className="font-mono text-xs text-muted-foreground">{delivery.tracking_code}</span></span>
          : <span className="text-xs text-muted-foreground">Not started — save an update to give the buyer tracking</span>}
      </div>

      {closed ? (
        <p className="flex items-center gap-2 text-sm font-medium text-[var(--brand-green)]">
          <ShieldCheck className="h-4 w-4" />
          Buyer confirmed receipt {delivery?.buyer_confirmed_at && new Date(delivery.buyer_confirmed_at).toLocaleString()} — closed.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {(["preparing", "shipped", "out_for_delivery", "delivered", "failed", "cancelled"] as DeliveryStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  status === s
                    ? s === "failed" || s === "cancelled"
                      ? "border-red-300 bg-red-50 text-red-800"
                      : "border-[var(--brand-green)] bg-[var(--brand-green)] text-white"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {deliveryStatusLabel(s)}
              </button>
            ))}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor={`note-${orderId}`} className="text-xs">Note for buyer (optional)</Label>
              <Input
                id={`note-${orderId}`} value={note} maxLength={500}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Rider is around Rumuola"
                className="mt-1 rounded-full bg-card"
              />
            </div>
            <div>
              <Label htmlFor={`rider-${orderId}`} className="text-xs">Rider name (optional)</Label>
              <Input id={`rider-${orderId}`} value={riderName} maxLength={80} onChange={(e) => setRiderName(e.target.value)} placeholder="Who is delivering?" className="mt-1 rounded-full bg-card" />
            </div>
            <div>
              <Label htmlFor={`riderphone-${orderId}`} className="text-xs">Rider phone (optional)</Label>
              <Input id={`riderphone-${orderId}`} value={riderPhone} maxLength={30} onChange={(e) => setRiderPhone(e.target.value)} placeholder="+234…" className="mt-1 rounded-full bg-card" />
            </div>
            {status === "delivered" && (
              <>
                <div>
                  <Label htmlFor={`by-${orderId}`} className="text-xs">Received by (name)</Label>
                  <Input
                    id={`by-${orderId}`} value={receivedBy} maxLength={120}
                    onChange={(e) => setReceivedBy(e.target.value)}
                    placeholder="Who collected it?"
                    className="mt-1 rounded-full bg-card"
                  />
                </div>
                <div>
                  <Label htmlFor={`code-${orderId}`} className="text-xs">Buyer's delivery code (if they gave it)</Label>
                  <Input
                    id={`code-${orderId}`} value={code} maxLength={12} inputMode="numeric"
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="6-digit code"
                    className="mt-1 rounded-full bg-card font-mono tracking-widest"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void onPhoto(f); }}
            />
            <Button
              type="button" size="sm" variant="outline" disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="rounded-full border-[var(--brand-green)] font-semibold text-[var(--brand-green-deep)]"
            >
              <Camera className="mr-1.5 h-3.5 w-3.5" />
              {uploading ? "Uploading…" : proofUrl ? "Change proof photo" : "Add proof photo"}
            </Button>
            {proofUrl && (
              <img src={optimizedImageUrl(proofUrl, 160)} alt="Proof of delivery" className="h-10 w-10 rounded-lg object-cover" />
            )}
            <Button
              type="button" size="sm" disabled={busy || uploading} onClick={save}
              className="ml-auto rounded-full bg-[var(--brand-orange)] px-4 font-semibold text-white hover:bg-[oklch(0.62_0.19_45)]"
            >
              {busy ? "Saving…" : "Save & notify buyer"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
