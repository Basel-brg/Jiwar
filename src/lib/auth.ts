import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import argon2 from "argon2";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { ApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { SupplierVerificationStatus } from "@/types/contracts";

/**
 * Jiwar session auth.
 * - Passwords: Argon2id.
 * - Session: stateless HMAC-SHA256 signed token in an HttpOnly + SameSite=Lax cookie.
 *   The payload carries ONLY the user id + expiry. Role / supplier status are always
 *   re-read from the DB on every request (never trusted from the cookie).
 */

export const SESSION_COOKIE = "jiwar_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return getServerEnv().AUTH_SECRET;
}

// ---------- Passwords ----------

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// ---------- Token signing ----------

const tokenPayloadSchema = z.object({ uid: z.string().min(1), exp: z.number().int() }).strict();

function sign(data: string): string {
  return createHmac("sha256", getSecret()).update(data).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): string | null {
  if (token === undefined) return null;
  const [payload, signature] = token.split(".");
  if (payload === undefined || signature === undefined) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const parsed = tokenPayloadSchema.safeParse(raw);
  if (!parsed.success) return null;
  if (parsed.data.exp < Math.floor(Date.now() / 1000)) return null;
  return parsed.data.uid;
}

// ---------- Cookie helpers (Route Handlers / Server Actions only) ----------

export async function setSessionCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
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
  const userId = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (userId === null) return null;

  const user = await prisma.accountUser.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      phone: true,
      role: true,
      supplier: { select: { id: true, verificationStatus: true, contactName: true, phone: true } },
    },
  });
  if (user === null) return null;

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

/**
 * Guard for Route Handlers. Throws AuthError(401|403); catch it with `authErrorResponse`.
 *   const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
 */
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
  if (opts.role === "SUPPLIER" && opts.approvedOnly === true && session.supplierStatus !== "APPROVED") {
    throw new AuthError(403, "SUPPLIER_NOT_APPROVED");
  }
  return session;
}

/** Converts AuthError into a JSON Response; returns null for any other error. */
export function authErrorResponse(error: unknown): Response | null {
  if (error instanceof AuthError) {
    return Response.json({ error: error.code }, { status: error.status });
  }
  return null;
}
