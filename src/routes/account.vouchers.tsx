import { createFileRoute } from "@tanstack/react-router";
import { TicketPercent } from "lucide-react";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { CreditWallet } from "@/components/credit-wallet";

export const Route = createFileRoute("/account/vouchers")({
  head: accountHead("Vouchers & credit"),
  component: Page,
});

function Page() {
  return (
    <AccountSubPage title="Vouchers &" accent="credit">
      <p className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
        <TicketPercent className="h-4 w-4" /> 5% cashback on every purchase paid through JFT
      </p>
      <CreditWallet />
      <p className="px-1 text-xs text-muted-foreground">
        Credit lands in your account automatically after you pay through the
        website and applies at checkout on your next order. It expires after
        90 days and cannot be cashed out.
      </p>
    </AccountSubPage>
  );
}
