import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-shell";

export function TrustPage({
  title,
  accent,
  intro,
  children,
}: {
  title: string;
  accent: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <PageShell>
      <section className="mx-auto max-w-3xl px-4 py-5 pb-14 sm:px-6 sm:py-8">
        <div className="ankara-pattern overflow-hidden rounded-[2rem] px-6 py-6 text-white shadow-md">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-green-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Active &amp; Live — Highly Recommended
          </span>
          <h1 className="mt-3 font-serif text-3xl">
            {title} <em className="text-[var(--brand-orange)]">{accent}</em>
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-white/85">{intro}</p>
        </div>

        <div className="mt-4 space-y-5 rounded-3xl border border-border bg-card p-5 text-sm leading-relaxed text-foreground/90 shadow-sm sm:p-7 [&_h2]:font-serif [&_h2]:text-lg [&_h2]:text-[var(--brand-green-deep)] [&_p]:mt-1.5 [&_ul]:mt-1.5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold">
          {[
            ["About", "/about"],
            ["Terms", "/terms"],
            ["Privacy", "/privacy"],
            ["Contact", "/contact"],
            ["Help", "/help"],
          ].map(([label, to]) => (
            <Link
              key={to}
              to={to}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-[var(--brand-green-deep)] shadow-sm transition hover:border-[var(--brand-green)]"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
