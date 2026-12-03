"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ChevronDown,
  LockKeyhole,
  LogIn,
  LogOut,
  Menu,
  PackageCheck,
  UserRound,
  X,
} from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";
import { useSignOut } from "@/modules/account/ui/useSignOut";

interface NavDestination {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
}

interface HeaderSession {
  userId: string;
  email: string;
  displayName: string | null;
  role: "USER" | "SUPPLIER" | "ADMIN";
}

const PRIMARY_NAV_ITEMS: readonly NavDestination[] = [
  {
    href: "/pools",
    label: "حملات الأحياء",
    match: (pathname) => pathname === "/pools" || pathname.startsWith("/pools/"),
  },
  {
    href: "/suppliers",
    label: "المورّدون",
    match: (pathname) => pathname === "/suppliers",
  },
  {
    href: "/track",
    label: "تتبع التوصيل والكود",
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

function isHeaderSession(value: unknown): value is HeaderSession {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.userId === "string" &&
    typeof v.email === "string" &&
    (v.role === "USER" || v.role === "SUPPLIER" || v.role === "ADMIN")
  );
}

function sessionLabel(session: HeaderSession): string {
  const name = session.displayName?.trim() ?? "";
  if (name.length > 0) return name;
  return session.email.split("@")[0] ?? session.email;
}

function AccountMenu({
  session,
  pathname,
  onSignOut,
  signingOut,
}: {
  session: HeaderSession;
  pathname: string;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const label = sessionLabel(session);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && containerRef.current !== null && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const itemClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
      active ? "bg-brand/10 font-semibold text-brand" : "text-ink hover:bg-surface-subtle"
    }`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="account-menu"
        className={`pressable inline-flex items-center gap-2 rounded-xl border py-1.5 pe-2.5 ps-1.5 text-sm font-semibold ${
          open || isRouteActive(pathname, "/account")
            ? "border-brand bg-brand/10 text-brand"
            : "border-border bg-surface text-ink hover:border-brand/50"
        }`}
      >
        <span
          aria-hidden="true"
          className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-xs font-bold text-surface"
        >
          {label.charAt(0)}
        </span>
        <span className="max-w-[9rem] truncate">{label}</span>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="account-menu"
          className="absolute end-0 top-full z-50 mt-2 w-60 origin-top rounded-2xl border border-border bg-surface p-1.5 shadow-[0_12px_32px_-12px_rgba(22,36,30,0.28)]"
        >
          <div className="border-b border-border px-3 pb-2.5 pt-2">
            <p className="truncate text-sm font-semibold text-ink">{label}</p>
            <p dir="ltr" className="truncate text-end text-xs text-ink-muted">
              {session.email}
            </p>
          </div>
          <nav aria-label="قائمة الحساب" className="flex flex-col gap-0.5 pt-1.5">
            <Link href="/account" className={itemClass(isRouteActive(pathname, "/account"))}>
              <UserRound className="h-4 w-4 text-brand" aria-hidden="true" />
              حسابي
            </Link>
            <Link href="/my-orders" className={itemClass(isRouteActive(pathname, "/my-orders"))}>
              <PackageCheck className="h-4 w-4 text-brand" aria-hidden="true" />
              طلباتي والتوصيل
            </Link>
            <button
              type="button"
             
              onClick={onSignOut}
              disabled={signingOut}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm text-danger transition-colors hover:bg-danger/5 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? "جاري الخروج..." : "تسجيل الخروج"}
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [session, setSession] = useState<HeaderSession | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setSession(null);
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      setSession(isHeaderSession(data) ? data : null);
    } catch {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    void loadSession();
  }, [pathname, loadSession]);

  const clearLocalSession = useCallback(() => {
    setSession(null);
    setMobileMenuOpen(false);
  }, []);
  const { signOutNow, signingOut: loggingOut } = useSignOut(clearLocalSession);

  function handleLogout() {
    void signOutNow();
  }

  const registerActive = isRouteActive(pathname, "/suppliers/register");
  const createActive = isRouteActive(pathname, "/create");
  const myOrdersActive = isRouteActive(pathname, "/my-orders");
  const loginActive = isRouteActive(pathname, "/login");
  const adminActive = isRouteActive(pathname, "/admin");
  const supplierPortalActive = isRouteActive(pathname, "/supplier");

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="pressable rounded-lg py-0.5">
          <JiwarLogo variant="horizontal" size="md" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-1 lg:flex"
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
          {session !== null && (
            <Link
              href="/my-orders"
              aria-current={myOrdersActive ? "page" : undefined}
              className={`pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                myOrdersActive
                  ? "bg-brand/10 font-semibold text-brand"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              }`}
            >
              <PackageCheck className="h-4 w-4 text-brand" />
              طلباتي والتوصيل
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {session === null ? (
            <>
              <Link
                href="/suppliers/register"
                aria-current={registerActive ? "page" : undefined}
                className="pressable hidden rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-transform hover:border-brand/50 active:scale-[0.97] xl:inline-flex"
              >
                انضم كمورّد
              </Link>
              <Link
                href="/login"
                aria-current={loginActive ? "page" : undefined}
                className={`pressable inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-transform active:scale-[0.97] ${
                  loginActive
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border bg-surface text-ink hover:border-brand/50"
                }`}
              >
                <LogIn className="h-4 w-4 text-brand" />
                تسجيل الدخول
              </Link>
            </>
          ) : (
            <>
              {session.role === "ADMIN" && (
                <Link
                  href="/admin"
                  aria-current={adminActive ? "page" : undefined}
                  className={`pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
                    adminActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-surface text-ink hover:border-brand/50"
                  }`}
                >
                  <LockKeyhole className="h-4 w-4 text-brand" />
                  الإدارة
                </Link>
              )}
              {session.role === "SUPPLIER" && (
                <Link
                  href="/supplier"
                  aria-current={supplierPortalActive ? "page" : undefined}
                  className={`pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
                    supplierPortalActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-surface text-ink hover:border-brand/50"
                  }`}
                >
                  <Building2 className="h-4 w-4 text-brand" />
                  بوابة المورّد
                </Link>
              )}
              <AccountMenu
                session={session}
                pathname={pathname}
                onSignOut={handleLogout}
                signingOut={loggingOut}
              />
            </>
          )}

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
          className="pressable inline-flex items-center justify-center rounded-xl p-2.5 text-ink hover:bg-surface-subtle lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-border bg-surface px-4 py-4 lg:hidden"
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

            {session !== null && (
              <Link
                href="/my-orders"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={myOrdersActive ? "page" : undefined}
                className={`pressable flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  myOrdersActive
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                }`}
              >
                <PackageCheck className="h-4 w-4 text-brand" />
                طلباتي والتوصيل
              </Link>
            )}

            <div className="my-1 border-t border-border" />

            <Link
              href="/create"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={createActive ? "page" : undefined}
              className="pressable rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-surface transition-transform hover:bg-brand-hover active:scale-[0.97]"
            >
              افتح جمعية
            </Link>

            {session === null ? (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={loginActive ? "page" : undefined}
                  className="pressable flex items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
                >
                  <LogIn className="h-4 w-4 text-brand" />
                  تسجيل الدخول / إنشاء حساب
                </Link>
                <Link
                  href="/suppliers/register"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={registerActive ? "page" : undefined}
                  className="pressable rounded-xl border border-border bg-surface px-4 py-2.5 text-center text-sm font-semibold text-ink hover:border-brand/50"
                >
                  انضم كمورّد
                </Link>
              </>
            ) : (
              <>
                {session.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="pressable flex items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink"
                  >
                    <LockKeyhole className="h-4 w-4 text-brand" />
                    بوابة الإدارة
                  </Link>
                )}
                {session.role === "SUPPLIER" && (
                  <Link
                    href="/supplier"
                    onClick={() => setMobileMenuOpen(false)}
                    className="pressable flex items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink"
                  >
                    <Building2 className="h-4 w-4 text-brand" />
                    بوابة المورّد
                  </Link>
                )}
                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isRouteActive(pathname, "/account") ? "page" : undefined}
                  className="pressable flex items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
                >
                  <UserRound className="h-4 w-4 text-brand" />
                  حسابي
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="pressable flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-canvas px-4 py-2.5 text-sm font-medium text-danger"
                >
                  <LogOut className="h-4 w-4" />
                  تسجيل الخروج ({session.displayName ?? session.email})
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
