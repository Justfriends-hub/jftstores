import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { FollowedSection } from "@/components/account-hub";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/followed")({
  head: accountHead("Followed sellers"),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  return (
    <AccountSubPage title="Followed" accent="sellers">
      {user && <FollowedSection userId={user.id} />}
    </AccountSubPage>
  );
}
