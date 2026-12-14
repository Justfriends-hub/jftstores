import { createFileRoute } from "@tanstack/react-router";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { WishlistSection } from "@/components/account-hub";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account/wishlist")({
  head: accountHead("Wishlist"),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  return (
    <AccountSubPage title="Your" accent="wishlist">
      {user && <WishlistSection userId={user.id} />}
    </AccountSubPage>
  );
}
