import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { RecentSection } from "@/components/account-hub";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/recent")({
  head: accountHead("Recently viewed"),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  return (
    <AccountSubPage title="Recently" accent="viewed">
      <RecentSection />
    </AccountSubPage>
  );
}
