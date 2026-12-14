// Terms & Conditions acceptance gate (Mark, 14 Dec 2026).
// Pressing Google sign-in without accepting the T&C pops up the full
// terms in a scrollable dialog: Accept & continue proceeds to Google
// One Tap, Decline = no login. Acceptance is remembered (versioned)
// in localStorage so it is not asked every time; the checkbox under
// the Google button shows the state and can revoke it.
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GoogleOneTap } from "@/components/google-one-tap";

// Bump when the terms change materially — everyone is asked again.
export const TERMS_VERSION = "2026-12-14-cashback-pending";
const STORAGE_KEY = "jft-terms-accepted";
const CHANGE_EVENT = "jft-terms-changed";

function readAccepted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === TERMS_VERSION;
  } catch {
    return false;
  }
}

export function useTermsAcceptance() {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const sync = () => setAccepted(readAccepted());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const accept = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, TERMS_VERSION);
    } catch {
      // storage unavailable — acceptance lasts for this page view only
    }
    setAccepted(true);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const revoke = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setAccepted(false);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { accepted, accept, revoke };
}

/** Full terms text — shared by the popup and the /terms page. */
export function TermsContent() {
  return (
    <div className="space-y-5 text-sm leading-relaxed text-muted-foreground [&_h2]:mb-1 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-foreground [&_li]:ml-4 [&_li]:list-disc">
      <div>
        <h2>The marketplace</h2>
        <p>
          JFT Stores connects buyers with independent sellers. Each store is run by its owner,
          who is responsible for their products, prices, stock and delivery. JFT Stores provides
          the storefront, cart, messaging, negotiation and protected payment.
        </p>
      </div>
      <div>
        <h2>Negotiate the price</h2>
        <ul>
          <li>You can negotiate: make an offer on a product and the seller can accept or decline it.</li>
          <li>An accepted offer becomes the agreed price for that item in your cart.</li>
          <li>The price shown for an item is the price you pay for that item at checkout, before any delivery fee or JFT credit applied. An offer is not a completed sale until you pay.</li>
        </ul>
      </div>
      <div>
        <h2>5% cashback on every purchase</h2>
        <ul>
          <li>Buyers get <strong>5% cashback credit on every single purchase paid through the JFT Stores website</strong> — every order, every time.</li>
          <li>The credit is added to your account automatically after payment and you can use it on your next purchase at checkout.</li>
          <li>Cashback is 5% of the eligible amount shown at checkout. Delivery fees and any part of an order paid with existing credit do not earn new credit.</li>
          <li>Credit cannot be cashed out and expires 90 days after it is earned, so use it on your next order.</li>
        </ul>
      </div>
      <div>
        <h2>Pay protected — pay through the website</h2>
        <ul>
          <li>Pay through the JFT Stores checkout (processed securely by Paystack) so your payment is protected and recorded.</li>
          <li>Orders paid on JFT Stores are covered by buyer protection: if something goes wrong, report it from your chat or order and our admin team reviews the full conversation.</li>
          <li>Never pay a seller outside the checkout for an order placed here — payments made outside JFT Stores cannot be protected or verified by us.</li>
        </ul>
      </div>
      <div>
        <h2>Delivery</h2>
        <ul>
          <li>For now, delivery is handled by the seller. Confirm delivery area, fee and timing with the seller in your messages.</li>
          <li>Where tracking or proof of delivery is provided, check it before confirming you received your order.</li>
          <li>If delivery fails or the item is wrong or damaged, message the seller first, then report it through buyer protection.</li>
        </ul>
      </div>
      <div>
        <h2>Selling and shop subscription</h2>
        <ul>
          <li>Your store, products and prices must be real and lawful. No counterfeit, stolen or prohibited items.</li>
          <li>New stores start as <strong>pending review</strong>. While pending you can add products, photos and your theme in your dashboard; buyers cannot see the store yet. Once approved, everything you added shows to buyers.</li>
          <li>Opening a shop is free for the first month. After the free trial, keeping your shop live costs ₦5,000 per month or ₦50,000 per year, paid from your dashboard.</li>
          <li>If the trial or a paid period ends without payment, your shop is frozen: you can still see and manage it in your dashboard, but buyers cannot see your store or products until you renew.</li>
          <li>Keep your stock, prices, profile/cover photos and WhatsApp number up to date, fulfil paid orders promptly, and communicate honestly about delivery times.</li>
          <li>Stores that scam buyers or repeatedly fail to deliver will be removed.</li>
        </ul>
      </div>
      <div>
        <h2>Accounts</h2>
        <p>
          Keep your password private. You are responsible for activity on your account. We may
          suspend accounts that break these terms. We may update these terms; if we change them
          materially, you will be asked to accept the new version before signing in again.
        </p>
      </div>
      <p className="text-xs">Terms version {TERMS_VERSION}.</p>
    </div>
  );
}

export function TermsDialog({
  open,
  onOpenChange,
  onAccept,
  onDecline,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: () => void;
  onDecline?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-md flex-col rounded-3xl p-0">
        <DialogHeader className="px-5 pt-5 text-left">
          <DialogTitle className="font-serif text-2xl">
            Terms &amp; <em className="text-[var(--brand-orange)]">Conditions</em>
          </DialogTitle>
          <DialogDescription>
            Please read and accept to continue. Negotiate the price, pay protected, and get 5% cashback credit on every purchase paid through the website.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2 outline-none" tabIndex={0}>
          <TermsContent />
        </div>
        <DialogFooter className="flex-row gap-3 border-t border-border px-5 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-full font-semibold"
            onClick={() => {
              onOpenChange(false);
              onDecline?.();
            }}
          >
            Decline
          </Button>
          <Button
            type="button"
            className="h-12 flex-[2] rounded-full bg-[var(--brand-green)] font-semibold text-white shadow-md shadow-green-900/20 hover:bg-[var(--brand-green-deep)]"
            onClick={() => {
              onAccept();
              onOpenChange(false);
            }}
          >
            Accept &amp; continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Google sign-in behind the T&C gate. Before acceptance the button is
 * ours (same look) and pressing it opens the terms popup; the real
 * Google One Tap button only mounts after acceptance, so Google's
 * prompt can never fire before the user has accepted.
 */
export function GoogleSignInWithTerms() {
  const { accepted, accept, revoke } = useTermsAcceptance();
  const [open, setOpen] = useState(false);

  return (
    <div>
      {accepted ? (
        <GoogleOneTap />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-12 w-full items-center justify-center rounded-full border border-border bg-white text-sm font-semibold shadow-sm transition hover:bg-neutral-50"
        >
          <span className="mr-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-green)] text-[11px] font-bold text-white">G</span>
          Continue with Google
        </button>
      )}

      <div className="mt-3 flex items-start gap-2.5 px-1 text-left">
        <Checkbox
          id="terms-accepted"
          checked={accepted}
          onCheckedChange={(checked) => {
            // Ticking the box opens the terms — acceptance only
            // happens through Accept in the popup. Unticking revokes.
            if (checked) setOpen(true);
            else revoke();
          }}
          className="mt-0.5"
        />
        <label htmlFor="terms-accepted" className="cursor-pointer text-xs leading-relaxed text-muted-foreground">
          I accept the{" "}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setOpen(true);
            }}
            className="font-bold text-[var(--brand-orange)] hover:underline"
          >
            Terms &amp; Conditions
          </button>
        </label>
      </div>

      <TermsDialog
        open={open}
        onOpenChange={setOpen}
        onAccept={accept}
        onDecline={() => toast.error("You need to accept the Terms & Conditions to continue.")}
      />
    </div>
  );
}
