import { createFileRoute } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — JFT STORES — MARKETPLACE" },
      { name: "description", content: "The terms for buying and selling on JFT Stores, the marketplace for independent store owners." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <TrustPage
      title="Terms of"
      accent="use"
      intro="The simple rules for buying and selling on JFT Stores."
    >
      <div>
        <h2>The marketplace</h2>
        <p>
          JFT Stores connects buyers with independent sellers. Each store is run by its owner,
          who is responsible for their products, prices, stock and delivery. JFT Stores provides
          the storefront, cart, messaging and secure payment.
        </p>
      </div>
      <div>
        <h2>Buying</h2>
        <ul>
          <li>Prices are set by sellers and shown in naira (₦).</li>
          <li>Payment is processed securely by Paystack. Never pay a seller outside the checkout for an order placed here.</li>
          <li>Delivery is arranged between you and the seller after payment. Confirm delivery details in your messages.</li>
          <li>If something goes wrong with an order, message the seller first, then contact us through the Help page.</li>
        </ul>
      </div>
      <div>
        <h2>Selling</h2>
        <ul>
          <li>Your store, products and prices must be real and lawful. No counterfeit, stolen or prohibited items.</li>
          <li>Keep your stock, prices and WhatsApp number up to date.</li>
          <li>Fulfil paid orders promptly and communicate honestly about delivery times.</li>
          <li>Stores that scam buyers or repeatedly fail to deliver will be removed.</li>
        </ul>
      </div>
      <div>
        <h2>Accounts</h2>
        <p>
          Keep your password private. You are responsible for activity on your account. We may
          suspend accounts that break these terms.
        </p>
      </div>
    </TrustPage>
  );
}
