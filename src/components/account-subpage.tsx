import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageShell } from "@/components/site-shell";
import { useAuth } from "@/lib/auth";

/** Shared shell for /account/* sub-pages: back to hub + serif title. */
export function AccountSubPage({
  title, accent, children,
}: {
  title: string;
  accent?: string;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  return (
    <PageShell>
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <Link
          to="/account"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-green)] transition hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" /> My account
        </Link>
        <h1 className="font-serif text-[28px] leading-tight text-[var(--brand-green-deep)] sm:text-4xl">
          {title}
          {accent && <> <em className="text-[var(--brand-orange)]">{accent}</em></>}
        </h1>
        {loading || !user ? (
          <p className="py-8 text-sm text-muted-foreground">Loading…</p>
        ) : (
          children
        )}
      </section>
    </PageShell>
  );
}

export function accountHead(title: string) {
  return () => ({
    meta: [
      { title: `${title} — JFT Stores` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  });
}
