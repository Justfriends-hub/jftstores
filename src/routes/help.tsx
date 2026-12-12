import { createFileRoute, Link } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help — JFT STORES — MARKETPLACE" },
      { name: "description", content: "Help with buying, selling, payments, negotiation and delivery on JFT Stores." },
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
        <h2>How do I buy?</h2>
        <p>
          Add products from any stores to your cart — one cart works across every shop — then
          check out and pay securely with Paystack. The seller confirms and arranges delivery
          with you.
        </p>
      </div>
      <div>
        <h2>Can I negotiate the price?</h2>
        <p>
          Yes. Tap <strong>Negotiate Price</strong> on a product in your cart or at checkout and
          make the seller an offer. If they accept, your checkout total updates automatically.
        </p>
      </div>
      <div>
        <h2>How do I open a shop?</h2>
        <p>
          Create a free account, then <Link to="/sell" className="font-bold text-[var(--brand-orange)] hover:underline">open your storefront</Link>.
          Add your products, set your WhatsApp number, and share your shop link.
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
