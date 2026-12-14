import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Store } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
// import { lovable } from "@/integrations/lovable"; // commented out with redirect Google button (Mark, 14 Dec) — One Tap is the Google button now
import { useAuth } from "@/lib/auth";
import { GoogleSignInWithTerms, TermsDialog, useTermsAcceptance } from "@/components/terms-gate";
import { getSeoOrigin } from "@/lib/seo";

export const Route = createFileRoute("/register")({
  head: () => {
    const origin = getSeoOrigin();
    return {
    meta: [
      { title: "Create Your Account — JFT Stores" },
      { name: "description", content: "Join JFT Stores — negotiate prices with independent Nigerian sellers, pay protected on the website, or open your own storefront — fully live and ready." },
      { property: "og:title", content: "Create Your Account — JFT Stores" },
      { property: "og:description", content: "Join JFT Stores — negotiate the price, pay protected, or open your own shop (first month free)." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${origin}/register` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Create your account — JFT STORES — MARKETPLACE" },
      { name: "twitter:description", content: "Join JFT Stores — negotiate the price, pay protected." },
    ],
    links: [{ rel: "canonical", href: `${origin}/register` }],
  };
  },
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { accepted: termsAccepted, accept: acceptTerms } = useTermsAcceptance();
  const [termsOpen, setTermsOpen] = useState(false);

  // ---- BOUNCE HANDOFF (B) ----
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
    const handoffNext = sessionStorage.getItem("oauth_handoff_next") || "/sell";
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
          window.location.href = `${handoffOrigin.replace(/\/$/, "")}/auth/handoff#next=${encodeURIComponent(handoffNext)}`;
        }
      });
      return;
    }
    // Direct lovable visit — always throw to shop to kill watermark
    if (isLovableHost) {
      const SHOP = "https://jftstores.shop";
      supabase.auth.getSession().then(({ data }) => {
        const at = data.session?.access_token;
        const rt = data.session?.refresh_token;
        if (at && rt) {
          window.location.href = `${SHOP}/auth/handoff#access_token=${encodeURIComponent(at)}&refresh_token=${encodeURIComponent(rt)}&next=${encodeURIComponent(handoffNext)}`;
        } else {
          window.location.href = `${SHOP}${handoffNext}`;
        }
      });
      return;
    }
    navigate({ to: "/sell", replace: true });
  }, [user, navigate]);

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    // Same T&C gate as Google: popup first, accept to proceed.
    if (!termsAccepted) {
      setTermsOpen(true);
      return;
    }
    await doRegister();
  };

  const doRegister = async () => {
    setLoading(true);
    const host = window.location.hostname;
    const isLovableHost = host.includes("lovable.app") || host.includes("lovableproject.com");
    // Always land on shop to avoid watermark, even if they registered on lovable
    const redirectOrigin = isLovableHost ? "https://jftstores.shop" : window.location.origin;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${redirectOrigin}/sell`,
        data: { full_name: fullName },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Check your email to confirm your account.");
  };

  /* Redirect Google button commented out (Mark, 14 Dec) — keep One Tap (shows jftstores.shop)
  //   const onGoogle = async () => {
  //     const origin = window.location.origin;
  //     const { error } = await lovable.auth.signInWithOAuth("google", { redirect_uri: origin });
  //     if (error) toast.error(error instanceof Error ? error.message : "Google sign-in failed");
  //   };
  */

  return (
    <PageShell auth>
      <section className="mx-auto max-w-md px-4 py-5 pb-10 sm:px-6 sm:py-8">
        <div className="ankara-pattern overflow-hidden rounded-[2rem] px-6 py-5 text-white shadow-md">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-green-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Negotiate • Pay Protected
          </span>
          <h1 className="mt-2.5 font-serif text-3xl">
            Join <em className="text-[var(--brand-orange)]">JFT Stores</em>
          </h1>
        </div>

        <div className="mt-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <GoogleSignInWithTerms />
        {/* Redirect Google button commented out (Mark, 14 Dec) — One Tap above shows jftstores.shop
        <Button onClick={onGoogle} variant="outline" className="h-12 w-full rounded-full bg-white font-semibold shadow-sm">
          <span className="mr-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-green)] text-[11px] font-bold text-white">G</span>
          Continue with Google
        </Button>
        */}

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={onRegister} className="space-y-4">
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input id="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" placeholder="Your full name" className="mt-1.5 h-12 rounded-full px-4" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="mt-1.5 h-12 rounded-full px-4" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="Choose a password" className="mt-1.5 h-12 rounded-full px-4 pr-12" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-muted-foreground transition hover:text-[var(--brand-green-deep)]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">At least 8 characters — avoid common or leaked passwords.</p>
          </div>
          <Button type="submit" disabled={loading} className="h-12 w-full rounded-full bg-[var(--brand-green)] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]">
            {loading ? "Creating…" : "Create account"}
          </Button>
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 rounded-2xl bg-[oklch(0.96_0.03_85)] px-4 py-3 text-center text-xs font-medium text-[var(--brand-green-deep)]">
          <Store className="h-4 w-4 shrink-0 text-[var(--brand-orange)]" />
          Want to sell? You can open a free shop after signing up.
        </p>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-[var(--brand-orange)] hover:underline">Sign in</Link>
        </p>
        </div>
        <TermsDialog
          open={termsOpen}
          onOpenChange={setTermsOpen}
          onAccept={() => {
            acceptTerms();
            void doRegister();
          }}
          onDecline={() => toast.error("You need to accept the Terms & Conditions to continue.")}
        />
      </section>
    </PageShell>
  );
}
