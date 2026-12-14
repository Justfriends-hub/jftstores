// Google Identity Services (One Tap + button) sign-in.
// Runs on jftstores.shop itself, so Google shows "JFT Stores" /
// jftstores.shop instead of the Supabase project subdomain.
// Needs VITE_GOOGLE_CLIENT_ID (public OAuth client ID) at build time;
// without it this renders nothing and the redirect button below remains.
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

async function makeNonce(): Promise<[string, string]> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return [raw, hashed];
}

export function GoogleOneTap() {
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    async function init() {
      const [rawNonce, hashedNonce] = await makeNonce();
      if (cancelled || !window.google) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        nonce: hashedNonce,
        use_fedcm_for_prompt: true,
        callback: async (response: { credential?: string }) => {
          if (!response.credential) return;
          const { error } = await supabase.auth.signInWithIdToken({
            provider: "google",
            token: response.credential,
            nonce: rawNonce,
          });
          if (error) toast.error(error.message);
          else toast.success("Welcome!");
          // Auth state change in useAuth handles the redirect,
          // same as email login.
        },
      });
      if (buttonRef.current) {
        // Styled to match the old redirect button: full width, pill,
        // white, outline border, semibold (GIS controls its own text).
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(buttonRef.current.offsetWidth || 320, 400),
        });
      }
      window.google.accounts.id.prompt();
    }

    if (window.google) {
      void init();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => void init();
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  if (!CLIENT_ID) return null;
  // Shell matches the old button exactly: h-12, w-full, rounded-full,
  // white bg, border, shadow-sm. GIS button (40px) sits centred inside.
  return (
    <div className="relative flex h-12 w-full items-center justify-center overflow-hidden rounded-full border border-border bg-white font-semibold shadow-sm">
      {/* Fallback label behind GIS iframe (shows only if Google fails to load) */}
      <span className="pointer-events-none absolute flex items-center text-sm">
        <span className="mr-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-green)] text-[11px] font-bold text-white">G</span>
        Continue with Google
      </span>
      <div ref={buttonRef} className="relative flex w-full justify-center [&>div]:w-full" />
    </div>
  );
}
