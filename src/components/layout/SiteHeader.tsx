"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import {
  ShieldCheck,
  PlusCircle,
  Search,
  Building2,
  LockKeyhole,
  Menu,
  X,
  LayoutGrid,
  LogIn,
  LogOut,
  PackageCheck,
} from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";
import { getFirebaseClientAuth } from "@/lib/firebase-client";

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
    href: "/",
    label: "حملات الأحياء",
    match: (pathname) => pathname === "/" || pathname.startsWith("/pools/"),
  },
  {
    href: "/suppliers",
    label: "المورّدون الموثّقون",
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

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [session, setSession] = useState<HeaderSession | null>(null);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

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

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const fbAuth = getFirebaseClientAuth();
      if (fbAuth !== null) {
        await signOut(fbAuth).catch(() => undefined);
      }
      await fetch("/api/auth/logout", { method: "POST" });
      setSession(null);
      setMobileMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const registerActive = isRouteActive(pathname, "/suppliers/register");
  const createActive = isRouteActive(pathname, "/create");
  const myOrdersActive = isRouteActive(pathname, "/my-orders");
  const loginActive = isRouteActive(pathname, "/login");
  const adminActive = isRouteActive(pathname, "/admin");
  const supplierPortalActive = isRouteActive(pathname, "/supplier");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="pressable rounded-lg"
          onClick={() => setMobileMenuOpen(false)}
        >
          <JiwarLogo showTagline />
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
                className={`pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
                  active
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-ink hover:bg-surface-subtle"
                }`}
              >
                {item.href === "/suppliers" && (
                  <ShieldCheck className="h-4 w-4 text-brand" />
                )}
                {item.href === "/track" && (
                  <Search
                    className={`h-4 w-4 ${active ? "text-brand" : "text-ink-muted"}`}
                  />
                )}
                {item.label}
              </Link>
            );
          })}
          {session !== null && (
            <Link
              href="/my-orders"
              aria-current={myOrdersActive ? "page" : undefined}
              className={`pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
                myOrdersActive
                  ? "bg-brand/10 font-semibold text-brand"
                  : "text-ink hover:bg-surface-subtle"
              }`}
            >
              <PackageCheck className="h-4 w-4 text-brand" />
              طلباتي والتوصيل
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {session === null ? (
            <>
              <Link
                href="/suppliers/register"
                aria-current={registerActive ? "page" : undefined}
                className={`pressable hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium xl:inline-flex ${
                  registerActive
                    ? "border-brand bg-brand/10 font-semibold text-brand"
                    : "border-border bg-surface text-ink hover:border-brand/40"
                }`}
              >
                <Building2 className="h-4 w-4 text-brand" />
                انضم كمورّد
              </Link>

              <Link
                href="/login"
                aria-current={loginActive ? "page" : undefined}
                className={`pressable hidden items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold sm:inline-flex ${
                  loginActive
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border bg-surface text-ink hover:border-brand/40"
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
                  className={`pressable hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold lg:inline-flex ${
                    adminActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-surface text-ink hover:border-brand/40"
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
                  className={`pressable hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold lg:inline-flex ${
                    supplierPortalActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-surface text-ink hover:border-brand/40"
                  }`}
                >
                  <Building2 className="h-4 w-4 text-brand" />
                  بوابة المورّد
                </Link>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
                className="pressable hidden items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-ink-muted hover:border-danger/40 hover:text-danger disabled:opacity-60 lg:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                خروج
              </button>
            </>
          )}

          <Link
            href="/create"
            aria-current={createActive ? "page" : undefined}
            className={`pressable hidden items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold sm:inline-flex ${
              createActive
                ? "bg-brand-hover text-canvas ring-2 ring-accent ring-offset-2 ring-offset-canvas"
                : "bg-brand text-canvas hover:bg-brand-hover"
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            افتح جمعية لحيك
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? "إغلاق قائمة التنقل" : "فتح قائمة التنقل"}
            className="pressable inline-flex items-center justify-center rounded-xl border border-border bg-surface p-2.5 text-ink hover:border-brand/40 lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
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
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={isRouteActive(pathname, "/") ? "page" : undefined}
              className={`pressable flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                isRouteActive(pathname, "/")
                  ? "bg-brand/10 font-semibold text-brand"
                  : "text-ink hover:bg-surface-subtle"
              }`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              حملات الأحياء
            </Link>

            <Link
              href="/suppliers"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={
                isRouteActive(pathname, "/suppliers") ? "page" : undefined
              }
              className={`pressable flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                isRouteActive(pathname, "/suppliers")
                  ? "bg-brand/10 font-semibold text-brand"
                  : "text-ink hover:bg-surface-subtle"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
              المورّدون الموثّقون
            </Link>

            <Link
              href="/track"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={
                isRouteActive(pathname, "/track") ? "page" : undefined
              }
              className={`pressable flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                isRouteActive(pathname, "/track")
                  ? "bg-brand/10 font-semibold text-brand"
                  : "text-ink hover:bg-surface-subtle"
              }`}
            >
              <Search className="h-4 w-4 shrink-0 text-ink-muted" />
              تتبع التوصيل والكود
            </Link>

            {session !== null && (
              <Link
                href="/my-orders"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={myOrdersActive ? "page" : undefined}
                className={`pressable flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  myOrdersActive
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-ink hover:bg-surface-subtle"
                }`}
              >
                <PackageCheck className="h-4 w-4 shrink-0 text-brand" />
                طلباتي والتوصيل
              </Link>
            )}

            <Link
              href="/create"
              onClick={() => setMobileMenuOpen(false)}
              aria-current={createActive ? "page" : undefined}
              className={`pressable flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                createActive
                  ? "bg-brand-hover text-canvas"
                  : "bg-brand text-canvas hover:bg-brand-hover"
              }`}
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              افتح جمعية لحيك
            </Link>

            <div className="my-1 border-t border-border" />

            {session === null ? (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={loginActive ? "page" : undefined}
                  className={`pressable flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
                    loginActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-canvas text-ink hover:border-brand/40"
                  }`}
                >
                  <LogIn className="h-4 w-4 shrink-0 text-brand" />
                  تسجيل الدخول / إنشاء حساب
                </Link>

                <Link
                  href="/suppliers/register"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={registerActive ? "page" : undefined}
                  className={`pressable flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                    registerActive
                      ? "border-brand bg-brand/10 font-semibold text-brand"
                      : "border-border bg-canvas text-ink hover:border-brand/40"
                  }`}
                >
                  <Building2 className="h-4 w-4 shrink-0 text-brand" />
                  انضم كمورّد موثّق
                </Link>
              </>
            ) : (
              <>
                {session.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="pressable flex items-center gap-2.5 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-ink"
                  >
                    <LockKeyhole className="h-4 w-4 shrink-0 text-brand" />
                    بوابة الإدارة
                  </Link>
                )}
                {session.role === "SUPPLIER" && (
                  <Link
                    href="/supplier"
                    onClick={() => setMobileMenuOpen(false)}
                    className="pressable flex items-center gap-2.5 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-ink"
                  >
                    <Building2 className="h-4 w-4 shrink-0 text-brand" />
                    بوابة المورّد
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="pressable flex items-center gap-2.5 rounded-xl border border-danger/30 bg-canvas px-3.5 py-2.5 text-sm font-medium text-danger"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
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
