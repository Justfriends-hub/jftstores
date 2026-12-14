import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { sendPriceDropPush } from "@/lib/price-drop.functions";
import { displayPrice } from "@/lib/cashback";
import { CATEGORY_BATCHES, batchForCategory } from "@/lib/constants";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { optimizedImageUrl, uploadProductImage } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string | null;
  is_active: boolean;
  images: string[];
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
// Photos are shrunk on the phone before upload, so big camera files are
// fine — this only stops absurd picks.
const MAX = 25 * 1024 * 1024;

type PendingUpload = {
  id: string;
  file: File;
  previewUrl: string;
  status: "preparing" | "uploading" | "error";
  percent: number;
  error?: string;
};

export function ProductManager({ sellerId, shopPending = false, storeCategories = [] }: { sellerId: string; shopPending?: boolean; storeCategories?: string[] }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("id, name, description, price, stock, category, is_active, images")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setProducts((data ?? []) as Product[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, [sellerId]);

  async function toggleActive(p: Product) {
    const { error } = await supabase.from("products").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return toast.error(error.message);
    void load();
  }

  async function remove() {
    if (!deleteId) return;
    const { error } = await supabase.from("products").delete().eq("id", deleteId);
    setDeleteId(null);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    void load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl">Products ({products.length})</h2>
        <Button onClick={() => setCreating(true)} size="sm" className="rounded-full">
          <Plus className="mr-1 h-4 w-4" /> New product
        </Button>
      </div>

      {storeCategories.length === 0 && (
        <p className="mb-4 rounded-2xl border border-[var(--brand-orange)]/50 bg-[oklch(0.98_0.02_70)] p-3 text-sm text-[var(--brand-green-deep)]">
          Choose your store categories first (Store &amp; theme tab) — Gadgets batch,
          Clothes batch, or both. Products post under a category your store chose.
        </p>
      )}

      {shopPending && (
        <p className="mb-4 rounded-2xl border border-[var(--brand-orange)]/50 bg-[oklch(0.98_0.02_70)] p-3 text-sm text-[var(--brand-green-deep)]">
          Your store is pending review — keep adding products. They are hidden from buyers
          for now and will show automatically once your store is approved.
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : products.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">
          {shopPending ? "No products yet. Add your first product now — it will show to buyers once your store is approved." : "No products yet. Add your first product so customers can start buying."}
        </CardContent></Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p.id}>
              <Card>
                <CardContent className="p-4 flex gap-3">
                  <div className="h-16 w-16 rounded-md bg-muted overflow-hidden flex-shrink-0">
                    {p.images?.[0] && <img src={optimizedImageUrl(p.images[0], 200)} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{p.name}</p>
                        {p.category && <p className="text-xs text-muted-foreground">{batchForCategory(p.category)} · {p.category}</p>}
                        <p className="text-xs text-muted-foreground">You receive ₦{Number(p.price).toLocaleString()} · buyers see ₦{displayPrice(Number(p.price)).toLocaleString()} · stock {p.stock}</p>
                      </div>
                      <Badge variant={p.is_active && !shopPending ? "default" : "secondary"} className="text-[10px]">
                        {!p.is_active ? "hidden by you" : shopPending ? "pending approval" : "live"}
                      </Badge>
                    </div>
                    <div className="mt-2 flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(p)}><Pencil className="h-3 w-3" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleActive(p)}>{p.is_active ? "Hide" : "Show"}</Button>
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleteId(p.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {(creating || editing) && (
        <ProductDialog
          sellerId={sellerId}
          storeCategories={storeCategories}
          shopPending={shopPending}
          product={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => { setCreating(false); setEditing(null); void load(); }}
        />
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ProductDialog({ sellerId, product, onClose, onSaved, shopPending = false, storeCategories = [] }: {
  sellerId: string; product: Product | null; onClose: () => void; onSaved: () => void; shopPending?: boolean; storeCategories?: string[];
}) {
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price?.toString() ?? "",
    stock: product?.stock?.toString() ?? "0",
    category: product?.category ?? (storeCategories.length === 1 ? storeCategories[0] : ""),
    is_active: product?.is_active ?? true,
  });
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  // Hidden negotiation floor: only the seller ever sees this (RLS + server).
  const [minPrice, setMinPrice] = useState("");
  const [autoAccept, setAutoAccept] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const uploading = pending.some((p) => p.status !== "error");
  const priceDropPush = useServerFn(sendPriceDropPush);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!product) return;
    void (async () => {
      const { data } = await supabase
        .from("product_offer_settings")
        .select("min_price, auto_accept")
        .eq("product_id", product.id)
        .maybeSingle();
      if (data) {
        setMinPrice(String(data.min_price));
        setAutoAccept(data.auto_accept);
      }
    })();
  }, [product]);

  function patchPending(id: string, patch: Partial<PendingUpload>) {
    setPending((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function runUpload(entry: PendingUpload) {
    patchPending(entry.id, { status: "preparing", percent: 0, error: undefined });
    try {
      // Every new goods photo goes to Cloudinary, not Supabase storage.
      // Shrunk on the phone first; progress % shown on its tile.
      const url = await uploadProductImage(entry.file, {
        onUploadStart: () => patchPending(entry.id, { status: "uploading" }),
        onProgress: (percent) => patchPending(entry.id, { percent }),
      });
      URL.revokeObjectURL(entry.previewUrl);
      setPending((prev) => prev.filter((p) => p.id !== entry.id));
      setImages((prev) => (prev.length < 8 ? [...prev, url] : prev));
    } catch (e) {
      patchPending(entry.id, {
        status: "error",
        error: e instanceof Error ? e.message : "Image upload failed",
      });
    }
  }

  async function uploadFiles(files: FileList) {
    const room = 8 - images.length - pending.length;
    if (room <= 0) return toast.error("Max 8 images");
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user?.id) return toast.error("Not signed in");
    const entries: PendingUpload[] = [];
    for (const f of Array.from(files).slice(0, room)) {
      const heic = /image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
      if (!ALLOWED.includes(f.type) && !heic) { toast.error(`${f.name}: must be jpg/png/webp`); continue; }
      if (f.size > MAX) { toast.error(`${f.name}: photo too large (max 25MB)`); continue; }
      entries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file: f,
        previewUrl: URL.createObjectURL(f),
        status: "preparing",
        percent: 0,
      });
    }
    if (!entries.length) return;
    setPending((prev) => [...prev, ...entries]);
    // One at a time — parallel uploads on slow data starve each other.
    for (const entry of entries) await runUpload(entry);
  }

  function removePending(entry: PendingUpload) {
    URL.revokeObjectURL(entry.previewUrl);
    setPending((prev) => prev.filter((p) => p.id !== entry.id));
  }

  async function save() {
    const name = form.name.trim();
    const price = parseFloat(form.price);
    const stock = parseInt(form.stock || "0", 10);
    if (!name) return toast.error("Name required");
    if (name.length > 200) return toast.error("Name too long");
    if (!Number.isFinite(price) || price < 0) return toast.error("Invalid price");
    if (!Number.isInteger(stock) || stock < 0) return toast.error("Invalid stock");
    if (form.description.length > 2000) return toast.error("Description too long");
    if (storeCategories.length > 0 && !form.category)
      return toast.error("Choose which of your store categories this product goes under.");
    if (storeCategories.length > 0 && form.category && !storeCategories.includes(form.category) && form.category !== product?.category)
      return toast.error("Post under one of your store categories — add it in Store & theme first (twice-a-month limit).");
    const min = minPrice.trim() === "" ? null : parseFloat(minPrice);
    if (min !== null && (!Number.isFinite(min) || min <= 0)) return toast.error("Invalid lowest price");
    if (min !== null && min >= price) return toast.error("Lowest amount must be below your price");

    setSaving(true);
    const payload = {
      seller_id: sellerId,
      name,
      description: form.description.trim().slice(0, 2000) || null,
      price,
      stock,
      category: form.category.trim().slice(0, 60) || null,
      is_active: form.is_active,
      images,
    };
    const { data: saved, error } = product
      ? await supabase.from("products").update(payload).eq("id", product.id).select("id").single()
      : await supabase.from("products").insert(payload).select("id").single();
    if (error || !saved) { setSaving(false); return toast.error(error?.message ?? "Save failed"); }

    // Hidden floor: upsert when set, remove when cleared.
    const offerError = min === null
      ? (await supabase.from("product_offer_settings").delete().eq("product_id", saved.id)).error
      : (await supabase.from("product_offer_settings").upsert({
          product_id: saved.id,
          seller_id: sellerId,
          min_price: min,
          auto_accept: autoAccept,
          updated_at: new Date().toISOString(),
        })).error;
    setSaving(false);
    if (offerError) return toast.error(`Product saved, but lowest price failed: ${offerError.message}`);
    // Phase 5: the DB trigger already created in-app price-drop
    // notifications for watchers; this is best-effort Web Push only.
    if (product && price < Number(product.price)) {
      void priceDropPush({
        data: { productId: saved.id, oldPrice: Number(product.price), newPrice: price },
      }).catch(() => {});
    }
    toast.success(product ? "Updated" : shopPending ? "Added — shows to buyers once approved" : "Created");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "New product"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Name *</Label>
            <Input value={form.name} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea rows={3} maxLength={2000} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Your price — you receive (₦) *</Label>
              <Input type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
              {parseFloat(form.price) > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-[var(--brand-green-deep)]">
                  Buyers see ₦{displayPrice(parseFloat(form.price)).toLocaleString()} — you receive ₦{parseFloat(form.price).toLocaleString()}
                </p>
              )}
            </div>
            <div>
              <Label>Stock</Label>
              <Input type="number" step="1" min="0" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} />
            </div>
            <div>
              <Label>Category *</Label>
              {storeCategories.length > 0 ? (
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Choose batch category…</option>
                  {CATEGORY_BATCHES.map((batch) => {
                    const mine = batch.categories.filter((c) => storeCategories.includes(c));
                    if (!mine.length) return null;
                    return (
                      <optgroup key={batch.name} label={batch.name}>
                        {mine.map((c) => <option key={c} value={c}>{c}</option>)}
                      </optgroup>
                    );
                  })}
                  {product?.category && !storeCategories.includes(product.category) && (
                    <option value={product.category}>{product.category} (current)</option>
                  )}
                </select>
              ) : (
                <Input value={form.category} maxLength={60} placeholder="Set store categories first"
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} />
              )}
            </div>
          </div>
          <div>
            <Label>Images ({images.length}/8)</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {images.map((url, i) => (
                <div key={url} className="relative h-20 w-20 rounded-md overflow-hidden border">
                  <img src={optimizedImageUrl(url, 200)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-0.5 right-0.5 bg-background/80 rounded-full p-0.5">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {pending.map((p) => (
                <div key={p.id} className="relative h-20 w-20 rounded-md overflow-hidden border">
                  <img src={p.previewUrl} alt="" className="h-full w-full object-cover opacity-50" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-background/40 px-1 text-center">
                    {p.status === "error" ? (
                      <>
                        <span className="text-[10px] font-semibold text-destructive">Failed</span>
                        <button type="button" onClick={() => void runUpload(p)}
                          className="rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold border">
                          Retry
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-bold">
                          {p.status === "preparing" ? "Preparing…" : `${p.percent}%`}
                        </span>
                        <span className="h-1 w-12 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full bg-[var(--brand-green-deep)] transition-all"
                            style={{ width: `${p.status === "preparing" ? 8 : p.percent}%` }} />
                        </span>
                      </>
                    )}
                  </div>
                  <button type="button" onClick={() => removePending(p)} aria-label="Remove photo"
                    className="absolute top-0.5 right-0.5 bg-background/80 rounded-full p-0.5">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {images.length + pending.length < 8 && (
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="h-20 w-20 rounded-md border-2 border-dashed text-xs text-muted-foreground hover:border-foreground/40">
                  + Add
                </button>
              )}
            </div>
            {pending.some((p) => p.status === "error") && (
              <p className="mt-1 text-[11px] text-destructive">
                {pending.find((p) => p.status === "error")?.error}
              </p>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple className="hidden"
              onChange={(e) => { if (e.target.files) void uploadFiles(e.target.files); e.target.value = ""; }} />
          </div>
          <div className="rounded-xl border border-dashed border-border p-3 space-y-2">
            <div>
              <Label>Lowest you'll receive (₦) — optional</Label>
              <Input type="number" step="0.01" min="0" value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)} placeholder="e.g. 12000" />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Hidden from buyers — only you can see this. This is the lowest amount YOU receive; buyer offers that give you at least this can close automatically.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={autoAccept} onChange={(e) => setAutoAccept(e.target.checked)} />
              Auto-accept offers that give me at least my lowest amount
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
            {shopPending ? "Show to buyers once my store is approved" : "Visible to customers"}
          </label>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || uploading}>{saving ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
