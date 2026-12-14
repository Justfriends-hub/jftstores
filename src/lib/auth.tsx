import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Role = "customer" | "seller" | "admin";

type AuthState = {
  user: User | null;
  session: Session | null;
  roles: Role[];
  loading: boolean;
  isBlocked: boolean;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isSeller: boolean;
  /** True when this user already owns a store (one store per user). */
  hasStore: boolean;
  myStore: { slug: string; business_name: string; status: string | null } | null;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isBlocked, setIsBlocked] = useState(false);
  const [myStore, setMyStore] = useState<AuthState["myStore"]>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserData = (userId: string) => {
      void supabase.from("user_roles").select("role").eq("user_id", userId).then(({ data }) => {
        setRoles((data ?? []).map((r) => r.role as Role));
      });
      // One store per user: ownership comes from the sellers row itself,
      // not only the seller role (new owners may not have the role yet,
      // which left the header saying "Open a store" — Mark, 14 Dec 2026).
      void supabase.from("sellers").select("slug,business_name,status").eq("user_id", userId).limit(1)
        .then(({ data }) => setMyStore(data?.[0] ?? null));
      void supabase.from("profiles").select("is_blocked").eq("id", userId).maybeSingle().then(({ data }) => {
        if (data?.is_blocked) {
          setIsBlocked(true);
          void supabase.auth.signOut();
        } else {
          setIsBlocked(false);
        }
      });
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      if (s?.user) {
        setTimeout(() => loadUserData(s.user.id), 0);
      } else {
        setRoles([]);
        setMyStore(null);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        loadUserData(data.session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    user: session?.user ?? null,
    session,
    roles,
    loading,
    isBlocked,
    isAdmin: roles.includes("admin"),
    isSeller: roles.includes("seller") || myStore !== null,
    hasStore: myStore !== null,
    myStore,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
