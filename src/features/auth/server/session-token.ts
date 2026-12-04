import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Pure session-token helpers (no cookies / env / DB) so they can be unit-tested.
 * Payload: user id (`uid`), session version (`sv`) and expiry (`exp`, unix seconds).
 * Tokens without `sv` (legacy) fail validation and force a re-login.
 */

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const tokenPayloadSchema = z
  .object({
    uid: z.string().min(1),
    sv: z.number().int().min(0),
    exp: z.number().int(),
  })
  .strict();

export interface SessionTokenClaims {
  userId: string;
  sessionVersion: number;
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function signSessionToken(
  claims: SessionTokenClaims,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: claims.userId,
      sv: claims.sessionVersion,
      exp: nowSeconds + SESSION_TTL_SECONDS,
    })
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the verified claims, or null for malformed / forged / expired / legacy tokens. */
export function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): SessionTokenClaims | null {
  if (token === undefined) return null;
  const [payload, signature] = token.split(".");
  if (payload === undefined || signature === undefined) return null;
  const expected = Buffer.from(sign(payload, secret));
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
  if (parsed.data.exp < nowSeconds) return null;
  return { userId: parsed.data.uid, sessionVersion: parsed.data.sv };
}

/** A token is only valid while its `sv` equals the user's current DB `sessionVersion`. */
export function isSessionVersionCurrent(tokenVersion: number, dbVersion: number): boolean {
  return tokenVersion === dbVersion;
}
