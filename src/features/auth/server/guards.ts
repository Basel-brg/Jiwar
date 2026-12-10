import "server-only";
import { redirect } from "next/navigation";
import { resolvePageGuardRedirect, type AccountRole } from "./guard-logic";
import { getSessionUser, type SessionUser } from "./session";

export { roleHome, resolvePageGuardRedirect, resolvePostAuthRedirect } from "./guard-logic";

export async function requirePageAnyAuth(redirectPath: string): Promise<SessionUser> {
  const session = await getSessionUser();
  const target = resolvePageGuardRedirect(session, { redirectPath });
  if (target !== null || session === null) {
    redirect(target ?? "/login");
  }
  return session;
}

export async function requirePageRole(
  role: "ADMIN",
  redirectPath: string
): Promise<Extract<SessionUser, { role: "ADMIN" }>>;
export async function requirePageRole(
  role: "SUPPLIER",
  redirectPath: string
): Promise<Extract<SessionUser, { role: "SUPPLIER" }>>;
export async function requirePageRole(
  role: "USER",
  redirectPath: string
): Promise<Extract<SessionUser, { role: "USER" }>>;
export async function requirePageRole(
  role: AccountRole,
  redirectPath: string
): Promise<SessionUser> {
  const session = await getSessionUser();
  const target = resolvePageGuardRedirect(session, {
    redirectPath,
    allowedRoles: [role],
  });
  if (target !== null || session === null) {
    redirect(target ?? "/login");
  }
  if (session.role !== role) {
    redirect(target ?? "/login");
  }
  return session;
}
