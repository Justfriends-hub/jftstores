import { createFileRoute } from "@tanstack/react-router";
import { TrustPage } from "@/components/trust-page";
import { TermsContent } from "@/components/terms-gate";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — JFT Stores" },
      { name: "description", content: "JFT Stores terms: negotiate the price, pay protected through the website, get 5% cashback credit on every purchase, seller-handled delivery, buyer protection and shop subscription." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <TrustPage
      title="Terms &"
      accent="conditions"
      intro="Negotiate the price, pay protected, get 5% cashback on every purchase — the rules for buying and selling on JFT Stores."
    >
      <TermsContent />
    </TrustPage>
  );
}
