import { z } from "zod";

/**
 * Client-safe pickup code format helpers (no node:crypto) shared by schemas and UI.
 * Generation lives in `pickup-code.ts` (server only).
 */

/** Unambiguous alphabet (no 0/1/I/L/O/U) used for newly generated pickup codes. */
export const PICKUP_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const PICKUP_CODE_LENGTH = 8;

const LEGACY_BODY = "\\d{4}";
const MODERN_BODY = `[${PICKUP_CODE_ALPHABET}]{${PICKUP_CODE_LENGTH}}`;

/** Accepts the new `JW-XXXXXXXX` format and the legacy `JW-NNNN` format (existing rows). */
export const PICKUP_CODE_REGEX = new RegExp(`^JW-(?:${LEGACY_BODY}|${MODERN_BODY})$`);
const BARE_CODE_REGEX = new RegExp(`^(?:${LEGACY_BODY}|${MODERN_BODY})$`);

/** Example shown in placeholders and hints. */
export const PICKUP_CODE_PLACEHOLDER = "JW-K7M2X9QA";
export const PICKUP_CODE_FORMAT_MESSAGE = "صيغة الكود غير صحيحة، مثال: JW-K7M2X9QA";

/**
 * Normalizes user-entered pickup codes (trim, uppercase, auto-prefix `JW-` for bare codes).
 */
export function normalizePickupCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (BARE_CODE_REGEX.test(cleaned)) {
    return `JW-${cleaned}`;
  }
  return cleaned;
}

export function isValidPickupCode(code: string): boolean {
  return PICKUP_CODE_REGEX.test(code);
}

/** Zod schema: trims, normalizes, and validates a pickup code (legacy + new format). */
export const pickupCodeSchema = z
  .string()
  .max(64, PICKUP_CODE_FORMAT_MESSAGE)
  .transform((v) => normalizePickupCode(v))
  .pipe(z.string().regex(PICKUP_CODE_REGEX, PICKUP_CODE_FORMAT_MESSAGE));
