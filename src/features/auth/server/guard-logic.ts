import { safeRedirectPath } from "../schemas";

export type AccountRole = "USER" | "SUPPLIER" | "ADMIN";

/** Default landing route for each authenticated role. */
export function roleHome(role: AccountRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "SUPPLIER":
      return "/supplier";
    case "USER":
      return "/suppliers";
  }
}

export interface PageGuardOptions {
  redirectPath: string;
  allowedRoles?: readonly AccountRole[];
}

/**
 * Pure decision function for Server Component page guards.
 * Returns null if access is allowed, or the redirect URL otherwise.
 */
export function resolvePageGuardRedirect(
  session: { role: AccountRole } | null,
  options: PageGuardOptions
): string | null {
  if (session === null) {
    const cleanTarget = safeRedirectPath(options.redirectPath);
    return cleanTarget !== null
      ? `/login?redirect=${encodeURIComponent(cleanTarget)}`
      : "/login";
  }
  if (
    options.allowedRoles !== undefined &&
    !options.allowedRoles.includes(session.role)
  ) {
    return roleHome(session.role);
  }
  return null;
}

function isPortalPath(path: string, portal: "/admin" | "/supplier"): boolean {
  return path === portal || path.startsWith(`${portal}/`);
}

/**
 * Resolves where to send a user after login/signup, blocking cross-role portal redirects.
 */
export function resolvePostAuthRedirect(
  role: AccountRole,
  requestedRedirect: string | undefined | null
): string {
  const home = roleHome(role);
  const requested = safeRedirectPath(requestedRedirect);
  if (requested === null) return home;

  if (role === "ADMIN" && isPortalPath(requested, "/supplier")) return home;
  if (role === "SUPPLIER" && isPortalPath(requested, "/admin")) return home;
  if (
    role === "USER" &&
    (isPortalPath(requested, "/admin") || isPortalPath(requested, "/supplier"))
  ) {
    return home;
  }
  return requested;
}
