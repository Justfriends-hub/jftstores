import { createFileRoute, Link } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help — Negotiating & Protected Payment | JFT Stores" },
      { name: "description", content: "How to negotiate the price on JFT Stores, how protected payment and buyer protection work when you pay on the website, plus selling and delivery help." },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <TrustPage
      title="Help"
      accent="centre"
      intro="Quick answers for buyers and sellers."
    >
      <div>
        <h2>Can I negotiate the price?</h2>
        <p>
          Yes — negotiation is the first thing JFT Stores is built for. Make the seller an
          offer on a product; if the price works it is accepted and your checkout total updates
          automatically. If not, the seller can accept or decline your offer in chat.
        </p>
      </div>
      <div>
        <h2>Is my money safe when I pay on JFT?</h2>
        <p>
          Pay through the website and your order is protected: checkout runs through Paystack,
          your order is recorded on JFT, and buyer protection lets you report a problem — not
          delivered, wrong or damaged item, or scam — for admin review with the full
          conversation. Deals paid outside JFT cannot be protected, so always pay on the site.
        </p>
      </div>
      <div>
        <h2>Do I get anything back when I pay on JFT?</h2>
        <p>
          Yes — you get 5% cashback credit on every single purchase paid through the
          website. It lands in your account automatically after payment, ready to use on
          your next order. Credit expires after 90 days and cannot be cashed out.
        </p>
      </div>
      <div>
        <h2>How do I buy?</h2>
        <p>
          Add products from any stores to your cart — one cart works across every shop — then
          check out and pay protected with Paystack. The seller confirms and arranges delivery
          with you.
        </p>
      </div>
      <div>
        <h2>How do I open a shop?</h2>
        <p>
          Create a free account, then <Link to="/sell" className="font-bold text-[var(--brand-orange)] hover:underline">open your storefront</Link>.
          Your store starts pending review: you can add products, photos and your theme
          straight away while it is being reviewed, and everything you added shows to
          buyers once your store is approved.
        </p>
      </div>
      <div>
        <h2>I paid but have not heard from the seller</h2>
        <p>
          Message the seller on WhatsApp or in your{" "}
          <Link to="/messages" className="font-bold text-[var(--brand-orange)] hover:underline">Messages</Link> with
          your payment reference. Keep that reference safe — it proves your payment.
        </p>
      </div>
      <div>
        <h2>I forgot my password</h2>
        <p>
          Go to <Link to="/login" className="font-bold text-[var(--brand-orange)] hover:underline">Sign in</Link>, enter
          your email, and tap <strong>Forgot password?</strong> — we will email you a reset link.
        </p>
      </div>
    </TrustPage>
  );
}
