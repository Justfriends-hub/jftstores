import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
// import { lovable } from "@/integrations/lovable"; // commented out with redirect Google button (Mark, 14 Dec) — One Tap is the Google button now
import { useAuth } from "@/lib/auth";
import { GoogleOneTap } from "@/components/google-one-tap";
import { getSeoOrigin } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "Sign in — JFT STORES — MARKETPLACE | Active & Highly Recommended" },
      { name: "description", content: "Sign in to JFT STORES — MARKETPLACE — highly recommended active marketplace. Track orders, message verified sellers, and manage your shop." },
      { property: "og:title", content: "Sign in — JFT STORES — MARKETPLACE" },
      { property: "og:description", content: "Sign in to JFT STORES — MARKETPLACE — join the active community of verified sellers and shoppers." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/login` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Sign in — JFT STORES — MARKETPLACE" },
      { name: "twitter:description", content: "Sign in to JFT STORES — MARKETPLACE — highly recommended active marketplace." },
    ],
    links: [{ rel: "canonical", href: `${origin}/login` }],
  };
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetting, setResetting] = useState(false);

  // ---- BOUNCE HANDOFF (B): if user was bounced from .shop, store handoff + bounce back ----
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const handoff = sp.get("handoff");
    if (handoff) {
      sessionStorage.setItem("oauth_handoff_origin", handoff);
      const n = sp.get("next");
      if (n) sessionStorage.setItem("oauth_handoff_next", n);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const host = window.location.hostname;
    const isLovableHost = host.includes("lovable.app") || host.includes("lovableproject.com");
    const handoffOrigin = sessionStorage.getItem("oauth_handoff_origin");
    const handoffNext = sessionStorage.getItem("oauth_handoff_next") || "/";
    // Case 1: bounced from shop — return to shop with tokens
    if (handoffOrigin && handoffOrigin.includes("jftstores.shop")) {
      supabase.auth.getSession().then(({ data }) => {
        const at = data.session?.access_token;
        const rt = data.session?.refresh_token;
        if (at && rt) {
          const target = `${handoffOrigin.replace(/\/$/, "")}/auth/handoff#access_token=${encodeURIComponent(at)}&refresh_token=${encodeURIComponent(rt)}&next=${encodeURIComponent(handoffNext)}`;
          sessionStorage.removeItem("oauth_handoff_origin");
          sessionStorage.removeItem("oauth_handoff_next");
          window.location.href = target;
        } else {
          const target = `${handoffOrigin.replace(/\/$/, "")}/auth/handoff#next=${encodeURIComponent(handoffNext)}`;
          window.location.href = target;
        }
      });
      return;
    }
    // Case 2: direct visit to lovable.app — kill watermark, always throw to .shop after any signin (Google or email)
    if (isLovableHost) {
      const SHOP = "https://jftstores.shop";
      const next = handoffNext !== "/" ? handoffNext : "/";
      supabase.auth.getSession().then(({ data }) => {
        const at = data.session?.access_token;
        const rt = data.session?.refresh_token;
        if (at && rt) {
          window.location.href = `${SHOP}/auth/handoff#access_token=${encodeURIComponent(at)}&refresh_token=${encodeURIComponent(rt)}&next=${encodeURIComponent(next)}`;
        } else {
          // still bounce — shop will pick up via cookie/session if available, or show login
          window.location.href = `${SHOP}${next}`;
        }
      });
      return;
    }
    // Normal shop login
    navigate({ to: "/", replace: true });
  }, [user, navigate]);

  const onEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back!");
  };

  const onForgotPassword = async () => {
    if (!email.trim()) {
      toast.error("Enter your email above first, then tap Forgot password");
      return;
    }
    setResetting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setResetting(false);
    if (error) return toast.error(error.message);
    toast.success("Password reset link sent — check your email.");
  };

  /* Redirect Google button commented out (Mark, 14 Dec) — keep One Tap (shows jftstores.shop)
  //   const onGoogle = async () => {
  //     // FIXED: Never throw shop users to lovable — stay on current host
  //     // Lovable backend now whitelists jftstores.shop (or fallback in lovable/index.ts handles it)
  //     const origin = window.location.origin;
  //     const { error } = await lovable.auth.signInWithOAuth("google", { redirect_uri: origin });
  //     if (error) {
  //       toast.error(error instanceof Error ? error.message : "Google sign-in failed");
  //     }
  //   };
  */

  return (
    <PageShell auth>
      <section className="mx-auto flex min-h-[calc(100dvh-57px)] w-full max-w-md flex-col justify-center px-4 py-5 sm:px-6">
        <div className="ankara-pattern overflow-hidden rounded-[2rem] px-6 py-5 text-white shadow-md">
          <h1 className="font-serif text-3xl">
            Welcome <em className="text-[var(--brand-orange)]">back</em>
          </h1>
          <p className="mt-1 text-sm text-white/85">Sign in to manage your shop or track your orders.</p>
        </div>

        <div className="mt-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <GoogleOneTap />
        {/* Redirect Google button commented out (Mark, 14 Dec) — One Tap above shows jftstores.shop
        <Button onClick={onGoogle} variant="outline" className="h-12 w-full rounded-full bg-white font-semibold shadow-sm">
          <span className="mr-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-green)] text-[11px] font-bold text-white">G</span>
          Continue with Google
        </Button>
        */}

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={onEmailLogin} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="mt-1.5 h-12 rounded-full px-4" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" className="mt-1.5 h-12 rounded-full px-4 pr-12" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-muted-foreground transition hover:text-[var(--brand-green-deep)]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <div className="mt-2 text-right">
              <button
                type="button"
                onClick={onForgotPassword}
                disabled={resetting}
                className="text-xs font-semibold text-[var(--brand-orange)] hover:underline disabled:opacity-60"
              >
                {resetting ? "Sending reset link…" : "Forgot password?"}
              </button>
            </div>
          </div>
          <Button type="submit" disabled={loading} className="h-12 w-full rounded-full bg-[var(--brand-green)] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link to="/register" className="font-bold text-[var(--brand-orange)] hover:underline">Create an account</Link>
        </p>
        </div>
      </section>
    </PageShell>
  );
}
