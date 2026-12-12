// Dual-domain aware OAuth — works on BOTH jftstores.shop and jftstores.lovable.app
// Lovable is still active and handles Google via Lovable Cloud Auth. We try Lovable first
// with window.location.origin; if it fails due to domain mismatch, we fallback to
// Supabase direct OAuth (which requires both domains whitelisted in Supabase dashboard).

import { supabase } from "../supabase/client";

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (provider: "google" | "apple" | "microsoft" | "lovable", opts?: SignInOptions) => {
      const redirectUri = opts?.redirect_uri ?? (typeof window !== "undefined" ? window.location.origin : undefined);
      // Direct Supabase OAuth. The Lovable broker path (/~oauth/initiate) 404s on
      // the custom domain jftstores.shop, so never route Google through it there.
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: provider as "google",
          options: { redirectTo: redirectUri },
        });
        if (error) return { error };
        return { redirected: true } as const;
      } catch (e) {
        return { error: e instanceof Error ? e : new Error(String(e)) };
      }
    },
  },
};
