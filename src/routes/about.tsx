import { createFileRoute, Link } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About JFT Stores — Negotiate the Price, Pay Protected" },
      { name: "description", content: "Negotiate the price with sellers, then pay protected on JFT Stores. Shop independent Nigerian stores in one cart — Port Harcourt delivery, Paystack checkout and buyer protection on every order paid on JFT." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <TrustPage
      title="About"
      accent="JFT Stores"
      intro="Negotiate the price. Pay protected. Many stores, one cart — shop small, live warm."
    >
      <div>
        <h2>What JFT Stores is</h2>
        <p>
          First: you can negotiate. JFT Stores is the Nigerian marketplace where buyers make
          sellers an offer and agree a price before paying — and when you pay through the
          website, your order is protected. It is built for independent store owners — the
          people already selling on WhatsApp and Instagram who deserve a proper shopfront.
          Every seller gets their own store, and buyers check out from many stores in one cart.
        </p>
      </div>
      <div>
        <h2>How it works</h2>
        <ul>
          <li>Negotiate the price: make the seller an offer right here on JFT.</li>
          <li>Pay protected through the website with Paystack — card, transfer or USSD. Your order is recorded and covered by buyer protection: report a problem and admin reviews it with the full conversation.</li>
          <li>Browse live stores and add products from different shops to one cart.</li>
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
