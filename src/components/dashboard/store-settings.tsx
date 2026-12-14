import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadStoreImage } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import { ThemePicker, type StoreTheme as Theme } from "@/components/theme-picker";
import { CategoryPicker } from "@/components/category-picker";
import { categoryEditsLeft, nextCategoryEditDate } from "@/lib/constants";

type SellerRow = {
  id: string;
  user_id: string;
  business_name: string;
  description: string | null;
  whatsapp_number: string | null;
  logo_url: string | null;
  banner_url: string | null;
  theme_id: string | null;
  category?: string | null;
  categories?: string[] | null;
};

export function StoreSettings({ seller, onChange }: { seller: SellerRow; onChange: () => void }) {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [form, setForm] = useState({
    business_name: seller.business_name,
    description: seller.description ?? "",
    whatsapp_number: seller.whatsapp_number ?? "",
  });
  const [themeId, setThemeId] = useState<string | null>(seller.theme_id);
  const [logoUrl, setLogoUrl] = useState(seller.logo_url);
  const [bannerUrl, setBannerUrl] = useState(seller.banner_url);
  const [saving, setSaving] = useState(false);
  // Category batches + twice-a-month edit limit (Mark, 14 Dec 2026).
  const initialCategories = seller.categories?.length
    ? seller.categories
    : seller.category
      ? [seller.category === "Fashion" ? "Fashion & Apparel" : seller.category === "Beauty" ? "Beauty & Skincare" : seller.category]
      : [];
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [editsThisMonth, setEditsThisMonth] = useState<number | null>(null);
  const [savingCategories, setSavingCategories] = useState(false);
  const categoriesChanged = JSON.stringify([...categories].sort()) !== JSON.stringify([...initialCategories].sort());
  const editsLeft = editsThisMonth === null ? null : categoryEditsLeft(editsThisMonth);

  useEffect(() => {
    const start = new Date();
    start.setDate(1); start.setHours(0, 0, 0, 0);
    void supabase
      .from("seller_category_edits")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", seller.id)
      .gte("created_at", start.toISOString())
      .then(({ count, error }) => setEditsThisMonth(error ? 0 : (count ?? 0)));
  }, [seller.id]);

  async function saveCategories() {
    if (categories.length === 0) return toast.error("Choose at least one category.");
    setSavingCategories(true);
    const { error } = await supabase
      .from("sellers")
      .update({ categories, category: categories[0] })
      .eq("id", seller.id);
    setSavingCategories(false);
    if (error) return toast.error(error.message);
    setEditsThisMonth((n) => (n === null ? n : n + 1));
    toast.success("Categories updated");
    onChange();
  }
  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.from("themes").select("id, slug, name, css_config").order("name");
      setThemes((data ?? []) as Theme[]);
    })();
  }, []);

  async function uploadImage(file: File, kind: "logo" | "banner") {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Max 5MB");
      return;
    }
    // Cloudinary (cloud "jftstores"), same as shop creation in sell.tsx.
    // The old Supabase "store-assets" bucket does not exist in the new project.
    try {
      const url = await uploadStoreImage(file);
      if (kind === "logo") setLogoUrl(url);
      else setBannerUrl(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
  }

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from("sellers")
      .update({
        business_name: form.business_name.trim().slice(0, 100),
        description: form.description.trim().slice(0, 2000) || null,
        whatsapp_number: form.whatsapp_number.trim().slice(0, 30) || null,
        logo_url: logoUrl,
        banner_url: bannerUrl,
        theme_id: themeId,
      })
      .eq("id", seller.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Store updated");
    onChange();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h3 className="font-serif text-lg">Branding</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Business name</Label>
              <Input value={form.business_name} onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))} maxLength={100} />
            </div>
            <div>
              <Label>WhatsApp number</Label>
              <Input value={form.whatsapp_number} onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))} placeholder="+30…" maxLength={30} />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={2000} rows={3} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Logo</Label>
              <div className="mt-1 flex items-center gap-3">
                {logoUrl && <img src={logoUrl} alt="logo" className="h-12 w-12 rounded-md object-cover border" />}
                <Button type="button" variant="outline" size="sm" onClick={() => logoRef.current?.click()}>Upload</Button>
                <input ref={logoRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], "logo")} />
                {logoUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setLogoUrl(null)}>Remove</Button>}
              </div>
            </div>
            <div>
              <Label>Banner</Label>
              <div className="mt-1 flex items-center gap-3">
                {bannerUrl && <img src={bannerUrl} alt="banner" className="h-12 w-24 rounded-md object-cover border" />}
                <Button type="button" variant="outline" size="sm" onClick={() => bannerRef.current?.click()}>Upload</Button>
                <input ref={bannerRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], "banner")} />
                {bannerUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setBannerUrl(null)}>Remove</Button>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h3 className="font-serif text-lg">Store categories</h3>
          <p className="text-sm text-muted-foreground">
            Your batches decide where buyers find you and what you can post.
            Sell phones and clothes? Pick from both the Gadgets and Clothes batches.
            Categories can be chosen or edited <strong>twice a month</strong> — your signup
            choice counted as the first in your first month.
          </p>
          <CategoryPicker value={categories} onChange={setCategories} disabled={editsLeft === 0} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-[var(--brand-green-deep)]">
              {editsLeft === null
                ? "Checking your category changes…"
                : editsLeft > 0
                  ? `${editsLeft} category change${editsLeft === 1 ? "" : "s"} left this month`
                  : `No category changes left this month — next change ${nextCategoryEditDate().toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`}
            </p>
            <Button
              type="button"
              onClick={saveCategories}
              disabled={savingCategories || !categoriesChanged || editsLeft === 0 || categories.length === 0}
              className="rounded-full"
            >
              {savingCategories ? "Saving…" : "Save categories"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h3 className="font-serif text-lg">Theme</h3>
          <p className="text-sm text-muted-foreground">Pick the look and feel of your storefront. Customers see this when they visit.</p>
          <ThemePicker themes={themes} themeId={themeId} onSelect={setThemeId} />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} className="rounded-full">{saving ? "Saving…" : "Save changes"}</Button>
      </div>
    </div>
  );
}
