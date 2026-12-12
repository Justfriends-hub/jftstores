import { createFileRoute, Link } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Contact JFT Stores or message a seller directly on WhatsApp." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <TrustPage
      title="Contact"
      accent="us"
      intro="The fastest way to reach a seller is WhatsApp. For everything else, start here."
    >
      <div>
        <h2>Message a seller</h2>
        <p>
          Every store page has a WhatsApp chat button for signed-in users, and you can also
          negotiate and message inside JFT Stores from your{" "}
          <Link to="/messages" className="font-bold text-[var(--brand-orange)] hover:underline">Messages</Link>.
        </p>
      </div>
      <div>
        <h2>Order problems</h2>
        <p>
          Message the seller first with your order details. If it is not resolved, keep your
          Paystack payment reference — it is how we trace and verify your payment.
        </p>
      </div>
      <div>
        <h2>Opening a shop</h2>
        <p>
          Stores are free. <Link to="/sell" className="font-bold text-[var(--brand-orange)] hover:underline">Open your free storefront</Link> and
          your shop link is ready to share on WhatsApp and Instagram.
        </p>
      </div>
    </TrustPage>
  );
}
