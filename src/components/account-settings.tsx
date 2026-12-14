import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Camera, ChevronRight, FileText, Globe, HelpCircle, KeyRound, Loader2,
  Mail, MapPin, Settings, ShieldCheck, Store, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { uploadStoreImage, optimizedImageUrl } from "@/lib/cloudinary";
import { PH_AREAS } from "@/lib/constants";
import {
  getEmailNotificationPref, setEmailNotificationPref,
} from "@/lib/notifications.functions";

type Profile = {
  full_name: string | null;
  whatsapp_number: string | null;
  avatar_url?: string | null;
  delivery_address?: string | null;
  delivery_area?: string | null;
  deletion_requested_at?: string | null;
};

function SectionTitle({ icon: Icon, children }: { icon: typeof Settings; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
      <Icon className="h-4 w-4" /> {children}
    </h3>
  );
}

function LinkRow({ to, icon: Icon, label, sub }: { to: string; icon: typeof Store; label: string; sub?: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 py-2.5 transition hover:opacity-80">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[oklch(0.95_0.03_150)] text-[var(--brand-green)]">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

export type AccountSettingsSection = "profile" | "address" | "notifications" | "management";

export function AccountSettings({
  userId, email, providers, hasStore, onNameChange, onAvatarChange, section,
}: {
  section: AccountSettingsSection;
  userId: string;
  email: string | undefined;
  providers: string[];
  hasStore: boolean;
  onNameChange?: (name: string) => void;
  onAvatarChange?: (url: string) => void;
}) {
  const getPref = useServerFn(getEmailNotificationPref);
  const setPref = useServerFn(setEmailNotificationPref);
  const fileRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState<string>(PH_AREAS[0]);
  const [emailOn, setEmailOn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteRequested, setDeleteRequested] = useState(false);

  const googleOnly = providers.includes("google") && !providers.includes("email");

  useEffect(() => {
    void (async () => {
      // Full select needs logic-account-settings.sql; fall back pre-SQL.
      let { data } = await supabase.from("profiles")
        .select("full_name,whatsapp_number,avatar_url,delivery_address,delivery_area,deletion_requested_at" as never)
        .eq("id", userId).maybeSingle();
      if (!data) {
        const basic = await supabase.from("profiles")
          .select("full_name,whatsapp_number").eq("id", userId).maybeSingle();
        data = basic.data as never;
      }
      const p = (data ?? {}) as Profile;
      setProfile(p);
      setName(p.full_name ?? "");
      setPhone(p.whatsapp_number ?? "");
      setAddress(p.delivery_address ?? "");
      if (p.delivery_area) setArea(p.delivery_area);
      setDeleteRequested(Boolean(p.deletion_requested_at));
      if (p.avatar_url) onAvatarChange?.(p.avatar_url);
    })();
    getPref().then((r) => setEmailOn(r.enabled)).catch(() => setEmailOn(true));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveProfile() {
    if (section === "profile" && !name.trim()) { toast.error("Please enter your name"); return; }
    setSaving(true);
    const patch = section === "address"
      ? {
          delivery_address: address.trim().slice(0, 300) || null,
          delivery_area: area,
        }
      : {
          full_name: name.trim().slice(0, 80),
          whatsapp_number: phone.trim().slice(0, 30) || null,
        };
    let { error } = await supabase.from("profiles").update(patch as never).eq("id", userId);
    if (error) {
      // Pre-SQL fallback: save what exists today.
      const basic = section === "address"
        ? { error }
        : await supabase.from("profiles")
            .update({ full_name: (patch as { full_name: string }).full_name, whatsapp_number: (patch as { whatsapp_number: string | null }).whatsapp_number })
            .eq("id", userId);
      error = basic.error;
      if (!error) toast.success("Saved — address saving switches on with the next update");
    }
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    if (section === "address") {
      try {
        localStorage.setItem("jfts.delivery.v1", JSON.stringify({ address: address.trim() }));
      } catch { /* noop */ }
    }
    if (section === "profile") onNameChange?.((patch as { full_name: string }).full_name);
    toast.success(section === "address" ? "Address saved" : "Settings saved");
  }

  async function onAvatar(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadStoreImage(file);
      const { error } = await supabase.from("profiles")
        .update({ avatar_url: url } as never).eq("id", userId);
      if (error) throw error;
      await supabase.auth.updateUser({ data: { avatar_url: url } });
      setProfile((p) => ({ ...(p ?? { full_name: null, whatsapp_number: null }), avatar_url: url }));
      onAvatarChange?.(url);
      toast.success("Profile photo updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function changePassword() {
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (password !== password2) { toast.error("Passwords do not match"); return; }
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password });
    setChangingPw(false);
    if (error) { toast.error(error.message); return; }
    setPassword(""); setPassword2("");
    toast.success(googleOnly ? "Password set — you can now also sign in with email" : "Password changed");
  }

  async function requestDelete() {
    const { error } = await supabase.from("profiles")
      .update({ deletion_requested_at: new Date().toISOString() } as never)
      .eq("id", userId);
    if (error) { toast.error(error.message); return; }
    setDeleteRequested(true);
    setConfirmDelete(false);
    toast.success("Delete request sent — we will confirm by email before anything is removed");
  }

  const toggleEmail = (on: boolean) => {
    setEmailOn(on);
    void setPref({ data: { enabled: on } }).catch(() => setEmailOn(!on));
  };

  return (
    <Card className="rounded-3xl shadow-sm">
      <CardContent className="space-y-6 p-5">
        {/* Profile */}
        {section === "profile" && (
        <div className="space-y-3">
          <SectionTitle icon={Camera}>Profile</SectionTitle>
          <div className="flex items-center gap-3">
            <img
              src={profile?.avatar_url ? optimizedImageUrl(profile.avatar_url, 160) : "/avatar.jpg"}
              alt=""
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[var(--brand-orange)]/50"
            />
            <div>
              <button
                type="button" disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-muted/60 disabled:opacity-60"
              >
                {uploading ? "Uploading…" : "Change photo"}
              </button>
              <input
                ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => void onAvatar(e.target.files?.[0])}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-name">Full name</Label>
              <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Your name" autoComplete="name" className="mt-1.5 h-11 rounded-full px-4" />
            </div>
            <div>
              <Label htmlFor="set-phone">Phone / WhatsApp</Label>
              <Input id="set-phone" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="+234…" autoComplete="tel" inputMode="tel" className="mt-1.5 h-11 rounded-full px-4" />
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="h-4 w-4 shrink-0" /> {email}
            <span className="text-xs">(sign-in email — contact support to change)</span>
          </p>
          <button
            type="button" disabled={saving} onClick={() => void saveProfile()}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-green)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
        )}

        {/* Delivery address */}
        {section === "address" && (
        <div className="space-y-3">
          <SectionTitle icon={MapPin}>Delivery address</SectionTitle>
          <div>
            <Label htmlFor="set-address">Saved address (Port Harcourt)</Label>
            <Input id="set-address" value={address} onChange={(e) => setAddress(e.target.value)}
              placeholder="House, street, area — e.g. 12 Aba Road, Rumuola"
              autoComplete="street-address" className="mt-1.5 h-11 rounded-full px-4" />
          </div>
          <div>
            <Label htmlFor="set-area">Delivery area</Label>
            <select
              id="set-area" value={area} onChange={(e) => setArea(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-full border border-input bg-background px-4 text-sm"
            >
              {PH_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <button
            type="button" disabled={saving} onClick={() => void saveProfile()}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-green)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save address
          </button>
        </div>
        )}

        {/* Notifications + display */}
        {section === "notifications" && (
        <div className="space-y-3">
          <SectionTitle icon={Mail}>Notifications &amp; display</SectionTitle>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Email notifications</p>
              <p className="text-xs text-muted-foreground">Order, offer and price-drop alerts in your email too.</p>
            </div>
            <Switch checked={emailOn ?? true} disabled={emailOn === null}
              onCheckedChange={toggleEmail} aria-label="Email notifications" />
          </div>
        </div>
        )}

        {/* Password (profile) */}
        {section === "profile" && (
        <div className="space-y-3">
          <SectionTitle icon={KeyRound}>{googleOnly ? "Set a password" : "Change password"}</SectionTitle>
          {googleOnly && (
            <p className="text-xs text-muted-foreground">
              You sign in with Google. Setting a password also lets you sign in with your email.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (8+ characters)" autoComplete="new-password"
              className="h-11 rounded-full px-4" aria-label="New password" />
            <Input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)}
              placeholder="Repeat new password" autoComplete="new-password"
              className="h-11 rounded-full px-4" aria-label="Repeat new password" />
          </div>
          <button
            type="button" disabled={changingPw || !password} onClick={() => void changePassword()}
            className="rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-muted/60 disabled:opacity-60"
          >
            {changingPw ? "Saving…" : googleOnly ? "Set password" : "Change password"}
          </button>
        </div>
        )}

        {/* Account management: display, links, close account */}
        {section === "management" && (
        <>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Globe className="h-4 w-4 shrink-0" /> Language: English · Currency: Nigerian naira (₦)
        </p>
        <div className="divide-y divide-border">
          {hasStore && (
            <LinkRow to="/dashboard" icon={Store} label="Store settings"
              sub="Shop name, photos, theme, billing" />
          )}
          <LinkRow to="/terms" icon={FileText} label="Terms & Conditions" />
          <LinkRow to="/privacy" icon={ShieldCheck} label="Privacy policy" />
          <LinkRow to="/help" icon={HelpCircle} label="Help & support" sub="Negotiate, pay protected, 5% cashback" />
        </div>

        {/* Delete account */}
        <div className="space-y-2 border-t border-border pt-4">
          {deleteRequested ? (
            <p className="text-sm text-muted-foreground">
              Delete-account request received. We will email you to confirm before
              anything is removed — your orders and credit stay until then.
            </p>
          ) : confirmDelete ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-destructive">Request account deletion?</p>
              <p className="text-xs text-muted-foreground">
                This sends a request only — nothing is wiped instantly. We confirm
                by email first, and open orders must finish.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => void requestDelete()}
                  className="rounded-full bg-destructive px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
                  Yes, send request
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)}
                  className="rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-muted/60">
                  Keep my account
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-2 text-sm font-semibold text-destructive transition hover:opacity-80">
              <Trash2 className="h-4 w-4" /> Close my account
            </button>
          )}
        </div>
        </>
        )}
      </CardContent>
    </Card>
  );
}
