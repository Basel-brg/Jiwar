"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

interface NavDestination {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
}

const PRIMARY_NAV_ITEMS: readonly NavDestination[] = [
  {
    href: "/",
    label: "حملات الأحياء",
    match: (pathname) => pathname === "/" || pathname.startsWith("/pools/"),
  },
  {
    href: "/suppliers",
    label: "المورّدون",
    match: (pathname) => pathname === "/suppliers",
  },
  {
    href: "/track",
    label: "تتبع حجزي",
    match: (pathname) => pathname === "/track" || pathname.startsWith("/track/"),
  },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/" || pathname.startsWith("/pools/");
  }
  if (href === "/suppliers") {
    return pathname === "/suppliers";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const registerActive = isRouteActive(pathname, "/suppliers/register");
  const createActive = isRouteActive(pathname, "/create");

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="pressable rounded-lg py-0.5">
          <JiwarLogo variant="horizontal" size="md" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-1 md:flex"
        >
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`pressable rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/suppliers/register"
            aria-current={registerActive ? "page" : undefined}
            className="pressable rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink transition-transform hover:border-brand/50 active:scale-[0.97]"
          >
            انضم كمورّد
          </Link>

          <Link
            href="/create"
            aria-current={createActive ? "page" : undefined}
            className="pressable rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-surface transition-transform hover:bg-brand-hover active:scale-[0.97]"
          >
            افتح جمعية
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileMenuOpen ? "إغلاق قائمة التنقل" : "فتح قائمة التنقل"}
          className="pressable inline-flex items-center justify-center rounded-xl border border-border bg-surface p-2.5 text-ink hover:border-brand/40 md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-border bg-surface px-4 py-4 md:hidden"
        >
          <nav
            aria-label="قائمة تنقل الجوال"
            className="mx-auto flex max-w-7xl flex-col gap-1.5"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`pressable rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-brand/10 font-semibold text-brand"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="my-1 border-t border-border" />

            <Link
              href="/suppliers/register"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={registerActive ? "page" : undefined}
              className="pressable rounded-xl border border-border bg-surface px-4 py-2.5 text-center text-sm font-semibold text-ink transition-transform hover:border-brand/50 active:scale-[0.97]"
            >
              انضم كمورّد
            </Link>

            <Link
              href="/create"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={createActive ? "page" : undefined}
              className="pressable rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-surface transition-transform hover:bg-brand-hover active:scale-[0.97]"
            >
              افتح جمعية
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
