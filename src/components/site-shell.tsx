import { Link, useLocation } from "@tanstack/react-router";
import { NotificationBell } from "@/components/notification-bell";
import {
  ShoppingBag,
  Search,
  User,
  LogOut,
  Store,
  MessageSquare,
  Home,
  LayoutGrid,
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
        className="absolute -top-2.5 left-0.5 h-3 w-8"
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
      <span className="text-[27px] font-black italic tracking-tight">
        <span className={light ? "text-white" : "text-[var(--brand-green)]"}>J</span>
        <span className="text-[var(--brand-orange)]">FT</span>
      </span>
      <span
        className={`mt-0.5 text-[9px] font-bold tracking-[0.44em] ${
          light ? "text-white/85" : "text-[var(--brand-green)]"
        }`}
      >
        STORES
      </span>
    </span>
  );
}

function SearchPill({ className = "" }: { className?: string }) {
  const [q, setQ] = useState("");
  return (
    <form
      action="/stores"
      method="get"
      className={`flex items-center rounded-full border border-border bg-card pl-4 pr-1.5 shadow-sm focus-within:ring-2 focus-within:ring-[var(--brand-green)]/40 ${className}`}
    >
      <Search className="h-4.5 w-4.5 shrink-0 text-[var(--brand-green)]" />
      <input
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search stores, products & more…"
        className="h-10 w-full bg-transparent px-2.5 text-sm placeholder:text-muted-foreground focus:outline-none"
      />
    </form>
  );
}

export function SiteHeader() {
  const { user, isSeller, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const { total: unreadTotal } = useUnreadMessages();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pt-3 pb-2 sm:gap-6 sm:px-6 md:py-3">
        <Link to="/" className="shrink-0 pt-1" aria-label="JFT Stores home">
          <JftLogo />
        </Link>

        <SearchPill className="mx-auto hidden w-full max-w-xl flex-1 md:flex" />

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          <Button asChild variant="ghost" size="sm" className="font-medium">
            <Link to="/stores">Browse stores</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="font-medium">
            <Link to="/sell">Sell on JFT</Link>
          </Button>
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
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
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"
            aria-label="Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand-orange)] px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-xs text-muted-foreground">{user.email}</div>
                <DropdownMenuSeparator />
                {isSeller ? (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <Store className="mr-2 h-4 w-4" /> My dashboard
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link to="/sell">
                      <Store className="mr-2 h-4 w-4" /> Open a store
                    </Link>
                  </DropdownMenuItem>
                )}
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
            <Button
              asChild
              size="sm"
              className="ml-1 hidden rounded-full bg-[var(--brand-green)] px-4 font-semibold text-white hover:bg-[var(--brand-green-deep)] sm:inline-flex"
            >
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile search row */}
      <div className="px-4 pb-3 md:hidden">
        <SearchPill className="w-full" />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="ankara-pattern mt-20 text-white">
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
              <Link to="/sell" className="hover:text-white">
                Open a free storefront
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white">
                Seller sign in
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
  const { user, isSeller } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();

  const item = (active: boolean) =>
    `flex flex-col items-center gap-0.5 text-[11px] font-medium ${
      active ? "text-[var(--brand-green)]" : "text-muted-foreground"
    }`;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-2 pb-1.5">
        <Link to="/" className={item(pathname === "/")}>
          <Home className="h-5 w-5" />
          Home
        </Link>
        <Link to="/stores" className={item(pathname.startsWith("/stores"))}>
          <LayoutGrid className="h-5 w-5" />
          Categories
        </Link>
        <Link to="/cart" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-muted-foreground" aria-label="Cart">
          <span className="relative -mt-7 grid h-14 w-14 place-items-center rounded-full bg-[var(--brand-orange)] text-white shadow-lg shadow-orange-500/30 ring-4 ring-background">
            <ShoppingBag className="h-6 w-6" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand-green)] px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </span>
          Cart
        </Link>
        <Link
          to={isSeller ? "/dashboard" : "/sell"}
          className={item(pathname.startsWith("/dashboard") || pathname.startsWith("/sell"))}
        >
          <Store className="h-5 w-5" />
          My Shop
        </Link>
        <Link
          to={user ? (isSeller ? "/dashboard" : "/messages") : "/login"}
          className={item(pathname.startsWith("/login") || pathname.startsWith("/messages"))}
        >
          <User className="h-5 w-5" />
          Account
        </Link>
      </div>
    </nav>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
