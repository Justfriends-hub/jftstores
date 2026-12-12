import { createFileRoute, Link } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — JFT STORES — MARKETPLACE" },
      { name: "description", content: "JFT Stores is a marketplace for independent store owners in Nigeria. Many stores, one cart — shop small, live warm." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <TrustPage
      title="About"
      accent="JFT Stores"
      intro="Many stores, one cart. Shop small. Live warm."
    >
      <div>
        <h2>What JFT Stores is</h2>
        <p>
          JFT Stores is a marketplace built for independent store owners — the people already
          selling on WhatsApp and Instagram who deserve a proper shopfront. Every seller gets a
          free store, buyers can message them on WhatsApp, negotiate a price, and check out from
          many stores in one cart.
        </p>
      </div>
      <div>
        <h2>How it works</h2>
        <ul>
          <li>Browse live stores and add products from different shops to one cart.</li>
          <li>Chat with the seller on WhatsApp, or negotiate the price right here.</li>
          <li>Pay securely with Paystack — card, transfer or USSD.</li>
          <li>The seller confirms your order and arranges delivery with you.</li>
        </ul>
      </div>
      <div>
        <h2>Sell with us</h2>
        <p>
          Opening a shop is free. <Link to="/sell" className="font-bold text-[var(--brand-orange)] hover:underline">Open your free storefront</Link> and
          start selling today.
        </p>
      </div>
    </TrustPage>
  );
}
