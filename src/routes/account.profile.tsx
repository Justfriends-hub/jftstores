import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { AccountSettings } from "@/components/account-settings";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/profile")({
  head: accountHead("Profile"),
  component: Page,
});

function Page() {
  const { user, hasStore } = useAuth();
  return (
    <AccountSubPage title="Your" accent="profile">
      {user && (
        <AccountSettings
          section="profile"
          userId={user.id}
          email={user.email}
          providers={(user.app_metadata?.providers as string[] | undefined) ?? []}
          hasStore={hasStore}
        />
      )}
    </AccountSubPage>
  );
}
