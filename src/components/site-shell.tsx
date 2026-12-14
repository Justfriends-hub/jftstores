import { Link, useLocation } from "@tanstack/react-router";
import { NotificationBell } from "@/components/notification-bell";
import { JftAi } from "@/components/jft-ai";
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  User,
  LogOut,
  Store,
  MessageSquare,
  Home,
  LayoutGrid,
  MapPin,
  ChevronDown,
  SlidersHorizontal,
  Mic,
  ArrowLeft,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useUnreadMessages } from "@/lib/use-unread";
import { UnreadBadge } from "@/components/unread-badge";
import { BRAND } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** JFT wordmark — green J, orange FT, leaf swoosh, STORES letterspaced below. */
export function JftLogo({ light = false }: { light?: boolean }) {
  return (
    <span className="relative inline-flex flex-col leading-none select-none">
      <svg
        viewBox="0 0 40 14"
        className="absolute -top-2.5 left-1 h-3.5 w-12"
        aria-hidden="true"
      >
        <path
          d="M2 12 Q14 0 38 3 Q22 5 12 12 Q6 15 2 12 Z"
          fill="var(--brand-orange)"
        />
        <path
          d="M4 12 Q16 4 34 4"
          fill="none"
          stroke="var(--brand-green)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[24px] font-black italic leading-[0.95] tracking-tight sm:text-[34px]">
        <span className={light ? "text-white" : "text-[var(--brand-green)]"}>J</span>
        <span className="text-[var(--brand-orange)]">FT</span>
      </span>
      <span
        className={`mt-0.5 text-[9px] font-bold tracking-[0.42em] ${
          light ? "text-white/85" : "text-[var(--brand-green)]"
        }`}
      >
        STORES
      </span>
      <svg viewBox="0 0 64 6" className="mt-0.5 h-1.5 w-16 self-end" aria-hidden="true">
        <path d="M2 5 Q32 -2 62 3" fill="none" stroke="var(--brand-orange)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function SearchPill({ className = "" }: { className?: string }) {
  const [q, setQ] = useState("");

  const voiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Rec) {
      document.querySelector<HTMLInputElement>('input[name="q"]')?.focus();
      return;
    }
    const rec = new Rec();
    rec.lang = "en-NG";
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      window.location.href = `/stores?q=${encodeURIComponent(text)}`;
    };
    rec.start();
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <form
        action="/stores"
        method="get"
        className="flex flex-1 items-center rounded-full border border-border bg-card pl-4 pr-1.5 shadow-sm focus-within:ring-2 focus-within:ring-[var(--brand-green)]/40"
      >
        <Search className="h-4.5 w-4.5 shrink-0 text-[var(--brand-green)]" />
        <input
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search stores, products & more..."
          className="h-8 w-full bg-transparent px-2.5 text-[13px] placeholder:text-muted-foreground focus:outline-none sm:h-11 sm:text-sm"
        />
        <Link
          to="/stores"
          aria-label="Browse categories"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border border-[var(--brand-green)]/40 text-[var(--brand-orange)] transition hover:bg-[oklch(0.95_0.03_150)]"
        >
          <SlidersHorizontal className="h-4.5 w-4.5" />
        </Link>
      </form>
      <button
        type="button"
        onClick={voiceSearch}
        aria-label="Voice search"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--brand-green)] text-white shadow-md shadow-green-900/20 transition hover:bg-[var(--brand-green-deep)] sm:h-11 sm:w-11"
      >
        <Mic className="h-5 w-5" />
      </button>
    </div>
  );
}

export function SiteHeader() {
  const { user, hasStore, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const { total: unreadTotal } = useUnreadMessages();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <span aria-hidden="true" className="absolute right-0 top-0 h-full w-[5px] opacity-80" style={{ background: "repeating-linear-gradient(45deg,#f97316 0 6px,#0b5a2a 6px 12px,#e8a33d 12px 18px,#fdf3e3 18px 24px)" }} />
      <div className="mx-auto flex max-w-7xl items-start gap-1.5 px-3.5 pt-2 pb-0 sm:gap-6 sm:px-6 md:items-center md:py-3">
        <Link to="/" className="w-[122px] shrink-0 pt-1.5" aria-label="JFT Stores home">
          <JftLogo />
          <span className="mt-1 block whitespace-nowrap font-serif text-[8.8px] italic leading-snug text-foreground/70 sm:mt-1 sm:max-w-none sm:text-[11px]">
            Many stores, one cart. Shop small.{" "}
            <span className="text-[var(--brand-orange)]">Live warm.</span>
          </span>
        </Link>

        <SearchPill className="mx-auto hidden w-full max-w-xl flex-1 md:flex" />

        <div className="ml-auto flex items-center gap-1.5 pt-1 sm:gap-2 md:ml-0">
          <Link
            to="/stores"
            className="mr-0.5 flex items-center gap-1 sm:mr-1 sm:gap-1.5"
            aria-label="Deliver to Port Harcourt, NG"
          >
            <MapPin className="h-5 w-5 text-[var(--brand-green)]" />
            <span className="leading-tight">
              <span className="block text-[10px] text-muted-foreground">Deliver to</span>
              <span className="flex items-center gap-0.5 whitespace-nowrap text-[12px] font-bold">
                Port Harcourt, NG <ChevronDown className="h-3.5 w-3.5" />
              </span>
            </span>
          </Link>

          {user && (
            <Link
              to="/messages"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full hover:bg-muted sm:inline-flex"
              aria-label="Messages"
            >
              <MessageSquare className="h-5 w-5" />
              {unreadTotal > 0 && (
                <span className="absolute -right-0.5 -top-0.5">
                  <UnreadBadge count={unreadTotal} />
                </span>
              )}
            </Link>
          )}

          <NotificationBell />

          <Link
            to="/cart"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm ring-1 ring-border transition hover:bg-muted sm:h-10 sm:w-10"
            aria-label="Cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand-orange)] px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="grid h-8 w-8 place-items-center overflow-hidden rounded-full ring-2 ring-[var(--brand-orange)]/50 sm:h-10 sm:w-10"
                  aria-label="Account"
                >
                  <img src="/avatar.jpg" alt="" className="h-full w-full object-cover" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-xs text-muted-foreground">{user.email}</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account">
                    <User className="mr-2 h-4 w-4" /> My account
                  </Link>
                </DropdownMenuItem>
                {hasStore ? (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <Store className="mr-2 h-4 w-4" /> My store
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link to="/sell">
                      <Store className="mr-2 h-4 w-4" /> Open a store
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/orders">
                    <ShoppingBag className="mr-2 h-4 w-4" /> My orders &amp; delivery
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <Store className="mr-2 h-4 w-4" /> Admin panel
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()}>
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              to="/login"
              aria-label="Sign in"
              className="grid h-8 w-8 place-items-center overflow-hidden rounded-full ring-2 ring-[var(--brand-orange)]/50 sm:h-10 sm:w-10"
            >
              <img src="/avatar.jpg" alt="" className="h-full w-full object-cover" />
            </Link>
          )}
        </div>
      </div>

      {/* Mobile search row */}
      <div className="px-3.5 pb-1 pt-0.5 md:hidden">
        <SearchPill className="w-full" />
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { hasStore } = useAuth();
  return (
    <footer className="ankara-pattern mt-8 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <JftLogo light />
          <p className="mt-4 text-sm leading-relaxed text-white/80">
            Many stores, one cart.{" "}
            <span className="font-serif italic text-[var(--brand-orange)]">
              Shop small. Live warm.
            </span>
          </p>
          <p className="mt-2 text-sm text-white/60">
            Free storefronts for independent sellers, WhatsApp built in.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold tracking-wide">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            <li>
              <Link to="/stores" className="hover:text-white">
                Browse stores
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-white">
                Your cart
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold tracking-wide">Sell with us</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            <li>
              {hasStore ? (
                <Link to="/dashboard" className="hover:text-white">
                  My store
                </Link>
              ) : (
                <Link to="/sell" className="hover:text-white">
                  Open a free storefront
                </Link>
              )}
            </li>
            <li>
              <Link to={hasStore ? "/dashboard" : "/login"} className="hover:text-white">
                {hasStore ? "Store dashboard" : "Seller sign in"}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold tracking-wide">About</h4>
          <p className="mt-3 text-sm leading-relaxed text-white/75">
            Built for independent store owners. Discover small shops, message them
            on WhatsApp, and check out in one place.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-white/75">
            <li><Link to="/about" className="hover:text-white">About us</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link to="/help" className="hover:text-white">Help</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15 py-4 pb-24 text-center text-xs text-white/60 md:pb-4">
        © {new Date().getFullYear()} {BRAND.name}. A marketplace for independent
        store owners.
      </div>
    </footer>
  );
}

/** Mobile bottom navigation — Option D phone view. */
export function MobileBottomNav() {
  const { user, hasStore } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();

  const item = (active: boolean) =>
    `flex flex-col items-center gap-0.5 text-[11px] font-medium ${
      active ? "text-[var(--brand-green)]" : "text-muted-foreground"
    }`;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5 pb-1">
        <Link to="/" className={item(pathname === "/")}>
          <Home className="h-5 w-5" />
          Home
        </Link>
        <Link to="/stores" className={item(pathname.startsWith("/stores"))}>
          <LayoutGrid className="h-5 w-5" />
          Categories
        </Link>
        <Link to="/cart" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-muted-foreground" aria-label="Cart">
          <span className="relative -mt-5 grid h-11 w-11 place-items-center rounded-full bg-[var(--brand-orange)] text-white shadow-lg shadow-orange-500/30 ring-4 ring-background">
            <ShoppingCart className="h-6 w-6" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand-green)] px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </span>
          Cart
        </Link>
        <Link
          to={hasStore ? "/dashboard" : "/sell"}
          className={item(pathname.startsWith("/dashboard") || pathname.startsWith("/sell"))}
        >
          <Store className="h-5 w-5" />
          {hasStore ? "My store" : "Open store"}
        </Link>
        <Link
          to={user ? "/account" : "/login"}
          className={item(pathname.startsWith("/account") || pathname.startsWith("/login"))}
        >
          <User className="h-5 w-5" />
          Account
        </Link>
      </div>
    </nav>
  );
}

/** Minimal header for sign-in / sign-up: back arrow + logo only, no search, no exits. */
export function AuthHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <span aria-hidden="true" className="absolute right-0 top-0 h-full w-[5px] opacity-80" style={{ background: "repeating-linear-gradient(45deg,#f97316 0 6px,#0b5a2a 6px 12px,#e8a33d 12px 18px,#fdf3e3 18px 24px)" }} />
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3.5 py-2.5 sm:px-6">
        <Link
          to="/"
          aria-label="Back to home"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card shadow-sm ring-1 ring-border transition hover:bg-muted"
        >
          <ArrowLeft className="h-5 w-5 text-[var(--brand-green-deep)]" />
        </Link>
        <Link to="/" className="w-[110px] shrink-0" aria-label="JFT Stores home">
          <JftLogo />
        </Link>
      </div>
    </header>
  );
}

export function PageShell({ children, auth = false }: { children: ReactNode; auth?: boolean }) {
  if (auth) {
    return (
      <div className="flex min-h-screen flex-col">
        <AuthHeader />
        <main className="flex-1">{children}</main>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileBottomNav />
      <JftAi />
    </div>
  );
}
