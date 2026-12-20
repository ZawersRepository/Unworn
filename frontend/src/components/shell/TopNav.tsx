"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  LogOut,
  Package,
  Search,
  Settings,
  Shirt,
  User,
  Wallet,
} from "lucide-react";

import { TokenTag } from "@/components/TokenTag";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLogout, useMe } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const logout = useLogout();

  const [searchValue, setSearchValue] = React.useState("");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = searchValue.trim();
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
  }

  const navLinkClass = (active: boolean) =>
    cn(
      "inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-medium transition-colors",
      active ? "bg-paper text-primary" : "text-ink hover:bg-paper"
    );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Wordmark */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="font-heading text-2xl font-semibold tracking-tight text-ink hover:text-primary"
          >
            Unworn
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            <Link href="/browse" className={navLinkClass(pathname.startsWith("/browse"))}>
              Browse
            </Link>
            <Link href="/swipe" className={navLinkClass(pathname.startsWith("/swipe"))}>
              Swipe
            </Link>
            <Link href="/sell" className={navLinkClass(pathname.startsWith("/sell"))}>
              Sell
            </Link>
            <Link href="/mall" className={navLinkClass(pathname.startsWith("/mall"))}>
              Mall
            </Link>
            <Link href="/map" className={navLinkClass(pathname.startsWith("/map"))}>
              Map
            </Link>
            <Link href="/wallet" className={navLinkClass(pathname.startsWith("/wallet"))}>
              Wallet
            </Link>
            <Link href="/plans" className={navLinkClass(pathname.startsWith("/plans"))}>
              Plans
            </Link>
            <Link href="/exchanges" className={navLinkClass(pathname.startsWith("/exchanges"))}>
              Exchanges
            </Link>
          </nav>
        </div>

        {/* Search */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden max-w-sm flex-1 items-center sm:flex"
        >
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search linen, denim, jackets..."
              aria-label="Search garments"
              className="h-10 pl-9"
            />
          </div>
        </form>

        {/* Auth-aware right controls */}
        <div className="flex items-center gap-2.5">
          {me ? (
            <>
              <Link
                href="/wallet"
                title={
                  me.wallet.available === 0 && me.wallet.locked > 0
                    ? `${me.wallet.locked} tokens locked until first approved listing`
                    : `${me.wallet.available} available tokens`
                }
                className="inline-flex items-center rounded-[10px] p-0.5 transition-opacity hover:opacity-90"
              >
                {me.wallet.available === 0 && me.wallet.locked > 0 ? (
                  <TokenTag amount={me.wallet.locked} variant="locked" />
                ) : (
                  <TokenTag amount={me.wallet.available} variant="compact" />
                )}
              </Link>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-paper pl-1.5 pr-2.5 text-sm font-medium text-ink transition-colors hover:border-primary/40 cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {getInitials(me.profile.display_name)}
                  </span>
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {me.profile.display_name}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </button>

                {menuOpen ? (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-56 rounded-[10px] border border-line bg-surface p-1.5 shadow-md"
                  >
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-sm font-medium text-ink">
                        {me.profile.display_name}
                      </p>
                      <p className="truncate text-xs text-muted">{me.email}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/me"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <User className="h-4 w-4 text-muted" aria-hidden="true" />
                        Profile &amp; wants
                      </Link>
                      <Link
                        href="/me/listings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <Shirt className="h-4 w-4 text-muted" aria-hidden="true" />
                        My listings
                      </Link>
                      <Link
                        href="/me/wishlist"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <Bookmark className="h-4 w-4 text-muted" aria-hidden="true" />
                        Saved wishlist
                      </Link>
                      <Link
                        href="/exchanges"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <Package className="h-4 w-4 text-muted" aria-hidden="true" />
                        Exchanges
                      </Link>
                      <Link
                        href="/wallet"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <Wallet className="h-4 w-4 text-muted" aria-hidden="true" />
                        Wallet ({me.wallet.available} tok)
                      </Link>
                      <Link
                        href="/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-paper"
                      >
                        <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                        Settings
                      </Link>
                    </div>

                    <div className="border-t border-line pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          logout.mutate();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-sm text-danger hover:bg-paper cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : isLoading ? (
            <div className="h-10 w-28 animate-pulse rounded-[10px] bg-line/60" aria-hidden="true" />
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild className="h-10 px-3 text-sm">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild className="h-10 px-4 text-sm">
                <Link href="/register">Join</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
