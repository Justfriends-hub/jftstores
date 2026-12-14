import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

// Layout for /account (hub, account.index) and /account/* sub-pages.
// Auth guard lives here so every sub-page is protected the same way.
export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your account — JFT Stores" },
      { name: "description", content: "Your JFT Stores account: credit, orders, notifications and settings." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AccountLayout,
});

function AccountLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/login", replace: true });
  }, [user, loading, navigate]);

  return <Outlet />;
}
