import { createFileRoute } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — JFT STORES — MARKETPLACE" },
      { name: "description", content: "How JFT Stores handles your data: account details, orders, messages and payments." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <TrustPage
      title="Your"
      accent="privacy"
      intro="What we collect, why, and what we never do with it."
    >
      <div>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: your name, email and password (stored securely, never in plain text).</li>
          <li>Order details: what you bought, from which store, and the contact details you give at checkout so sellers can reach you.</li>
          <li>Messages between buyers and sellers on the platform.</li>
          <li>For sellers: store name, description, products and WhatsApp number.</li>
        </ul>
      </div>
      <div>
        <h2>Payments</h2>
        <p>
          Card and bank details are handled by Paystack, our payment provider. JFT Stores never
          sees or stores your full card number.
        </p>
      </div>
      <div>
        <h2>What we never do</h2>
        <ul>
          <li>We never sell your personal data.</li>
          <li>Seller WhatsApp numbers are only shown to signed-in users, to protect sellers from scraping.</li>
          <li>We only share your order contact details with the seller you bought from.</li>
        </ul>
      </div>
      <div>
        <h2>Your choices</h2>
        <p>
          You can ask us to correct or delete your account data through the Help page. Deleting
          your account removes your store and products from the marketplace.
        </p>
      </div>
    </TrustPage>
  );
}
