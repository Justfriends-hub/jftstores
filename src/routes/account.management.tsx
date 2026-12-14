import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { AccountSettings } from "@/components/account-settings";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/management")({
  head: accountHead("Account management"),
  component: Page,
});

function Page() {
  const { user, hasStore } = useAuth();
  return (
    <AccountSubPage title="Account" accent="management">
      {user && (
        <AccountSettings
          section="management"
          userId={user.id}
          email={user.email}
          providers={(user.app_metadata?.providers as string[] | undefined) ?? []}
          hasStore={hasStore}
        />
      )}
    </AccountSubPage>
  );
}
