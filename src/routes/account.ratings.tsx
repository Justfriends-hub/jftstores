import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { RatingsSection } from "@/components/account-hub";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/ratings")({
  head: accountHead("Ratings & reviews"),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  return (
    <AccountSubPage title="Ratings &" accent="reviews">
      <RatingsSection />
    </AccountSubPage>
  );
}
