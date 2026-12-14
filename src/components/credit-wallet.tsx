import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Wallet } from "lucide-react";
import { myCredits } from "@/lib/cashback.functions";

type Credits = Awaited<ReturnType<typeof myCredits>>;

/** Buyer credit balance + history. Pay on JFT, get 5% back. */
export function CreditWallet({ preview }: { preview?: Credits }) {
  const fetchCredits = useServerFn(myCredits);
  const [data, setData] = useState<Credits | null>(preview ?? null);
  useEffect(() => {
    if (preview) return;
    fetchCredits().then(setData).catch(() => setData({ balance: 0, transactions: [], nextExpiry: null }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return null;
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            <Wallet className="h-4 w-4" /> JFT credit
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-[var(--brand-green-deep)]">
            ₦{data.balance.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Pay on JFT, get 5% back — credit applies at checkout on your next order.
            {data.nextExpiry && <> ₦{data.nextExpiry.amount.toLocaleString()} expires {new Date(data.nextExpiry.expiresAt).toLocaleDateString()}.</>}
          </p>
        </div>
        <span className="rounded-full bg-[var(--brand-orange)] px-3 py-1 text-xs font-bold text-white">5% back</span>
      </div>
      {data.transactions.length > 0 && (
        <ul className="mt-4 divide-y divide-border text-sm">
          {data.transactions.map((t) => (
            <li key={t.id} className="flex items-center justify-between py-2">
              <span className="capitalize text-muted-foreground">
                {t.type === "earn" ? "Earned — paid on JFT" : t.type === "spend" ? "Used at checkout" : t.type}
                {" · "}{new Date(t.created_at).toLocaleDateString()}
              </span>
              <span className={Number(t.amount) >= 0 ? "font-semibold text-emerald-700" : "font-semibold"}>
                {Number(t.amount) >= 0 ? "+" : "-"}₦{Math.abs(Number(t.amount)).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
