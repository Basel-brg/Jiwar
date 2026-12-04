import "server-only";
import { cookies } from "next/headers";
import argon2 from "argon2";
import { getServerEnv } from "@/lib/env";
import { ApiError } from "@/lib/http";
import type { SupplierVerificationStatus } from "@/types/contracts";
import { findSessionAccountUserById, findSessionVersionByUserId, incrementSessionVersion } from "./repository";
import {
  SESSION_TTL_SECONDS,
  isSessionVersionCurrent,
  signSessionToken,
  verifySessionToken,
  type SessionTokenClaims,
} from "./session-token";

/**
 * Jiwar session auth.
 * - Passwords: Argon2id.
 * - Session: stateless HMAC-SHA256 signed token in an HttpOnly + SameSite=Lax cookie.
 *   The payload carries ONLY the user id, session version (`sv`) + expiry. Role / supplier
 *   status are always re-read from the DB on every request (never trusted from the cookie).
 *   Tokens whose `sv` differs from the DB value are rejected (logout / password change revoke).
 */

export const SESSION_COOKIE = "jiwar_session";

function getSecret(): string {
  return getServerEnv().AUTH_SECRET;
}

// ---------- Passwords ----------

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// ---------- Token signing (pure helpers live in ./session-token) ----------

export function createSessionToken(userId: string, sessionVersion: number): string {
  return signSessionToken({ userId, sessionVersion }, getSecret());
}

export function readSessionToken(token: string | undefined): SessionTokenClaims | null {
  return verifySessionToken(token, getSecret());
}

// ---------- Cookie helpers (Route Handlers / Server Actions only) ----------

/** Issues a fresh session cookie bound to the user's CURRENT sessionVersion. */
export async function setSessionCookie(userId: string): Promise<void> {
  const record = await findSessionVersionByUserId(userId);
  if (record === null) throw new AuthError(401, "UNAUTHENTICATED");
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId, record.sessionVersion), {
    httpOnly: true,
    secure: getServerEnv().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Logout: revokes every outstanding token of the current user (sessionVersion + 1) when a
 * valid session exists, then clears the cookie. Safe to call without a session.
 */
export async function revokeCurrentSessionAndClearCookie(): Promise<void> {
  const session = await getSessionUser();
  if (session !== null) {
    await incrementSessionVersion(session.userId);
  }
  await clearSessionCookie();
}

// ---------- Session resolution ----------

export type SessionUser =
  | {
      userId: string;
      email: string;
      displayName: string | null;
      phone: string | null;
      role: "USER";
      supplierId: null;
      supplierStatus: null;
    }
  | {
      userId: string;
      email: string;
      displayName: string | null;
      phone: string | null;
      role: "ADMIN";
      supplierId: null;
      supplierStatus: null;
    }
  | {
      userId: string;
      email: string;
      displayName: string | null;
      phone: string | null;
      role: "SUPPLIER";
      supplierId: string;
      supplierStatus: SupplierVerificationStatus;
    };

/** Returns the verified session user (fresh from DB) or null. Never throws on bad cookies. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const claims = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (claims === null) return null;

  const user = await findSessionAccountUserById(claims.userId);
  if (user === null) return null;
  if (!isSessionVersionCurrent(claims.sessionVersion, user.sessionVersion)) return null;

  if (user.role === "USER") {
    return {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      phone: user.phone,
      role: "USER",
      supplierId: null,
      supplierStatus: null,
    };
  }
  if (user.role === "ADMIN") {
    return {
      userId: user.id,
      email: user.email,
      displayName: user.displayName ?? "مدير جِوار",
      phone: user.phone,
      role: "ADMIN",
      supplierId: null,
      supplierStatus: null,
    };
  }
  if (user.supplier === null) return null;
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName ?? user.supplier.contactName,
    phone: user.phone ?? user.supplier.phone,
    role: "SUPPLIER",
    supplierId: user.supplier.id,
    supplierStatus: user.supplier.verificationStatus,
  };
}

const AUTH_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "يجب تسجيل الدخول للمتابعة",
  FORBIDDEN_ROLE: "لا تملك صلاحية لهذا الإجراء",
  SUPPLIER_NOT_APPROVED: "حسابك غير موثّق بعد",
};

export class AuthError extends ApiError {
  constructor(status: 401 | 403, code: string, message?: string) {
    super(status, code, message ?? AUTH_MESSAGES[code] ?? "غير مصرح");
  }
}

type RequireOptions =
  | { role: "ADMIN" }
  | { role: "SUPPLIER"; approvedOnly?: boolean }
  | { role: "USER" };

/** Requires any authenticated account (USER, SUPPLIER, or ADMIN). */
export async function requireAnyAuth(): Promise<SessionUser> {
  const session = await getSessionUser();
  if (session === null) throw new AuthError(401, "UNAUTHENTICATED");
  return session;
}

/** Guard for Route Handlers. Throws AuthError(401|403), handled by handleRouteError. */
export async function requireAuth(opts: { role: "ADMIN" }): Promise<Extract<SessionUser, { role: "ADMIN" }>>;
export async function requireAuth(opts: { role: "USER" }): Promise<Extract<SessionUser, { role: "USER" }>>;
export async function requireAuth(opts: {
  role: "SUPPLIER";
  approvedOnly?: boolean;
}): Promise<Extract<SessionUser, { role: "SUPPLIER" }>>;
export async function requireAuth(opts: RequireOptions): Promise<SessionUser> {
  const session = await getSessionUser();
  if (session === null) throw new AuthError(401, "UNAUTHENTICATED");
  if (session.role !== opts.role) throw new AuthError(403, "FORBIDDEN_ROLE");
  if (
    opts.role === "SUPPLIER" &&
    opts.approvedOnly === true &&
    session.supplierStatus !== "APPROVED"
  ) {
    throw new AuthError(403, "SUPPLIER_NOT_APPROVED");
  }
  return session;
}
