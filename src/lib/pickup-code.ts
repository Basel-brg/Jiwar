import { randomInt } from "node:crypto";

export const PICKUP_CODE_REGEX = /^JW-\d{4}$/;

/**
 * Generates a cryptographically random 4-digit pickup code prefixed with JW-.
 */
export function generatePickupCode(): string {
  return `JW-${String(randomInt(1000, 10000))}`;
}

/**
 * Normalizes user-entered pickup codes (case-insensitive, auto-prefixing 4-digit inputs).
 */
export function normalizePickupCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (/^\d{4}$/.test(cleaned)) {
    return `JW-${cleaned}`;
  }
  return cleaned;
}

export function isValidPickupCode(code: string): boolean {
  return PICKUP_CODE_REGEX.test(code);
}

/**
 * Masks a phone number for public or semi-public API surfaces; never returns raw phone.
 */
export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/[\s-]+/g, "").trim();
  if (cleaned.length >= 7) {
    return `${cleaned.slice(0, 4)}***${cleaned.slice(-3)}`;
  }
  return "***";
}

/**
 * Abbreviates a neighbor's full name to first name + initial of last name for public feeds.
 */
export function abbreviateNeighborName(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/u)
    .filter((part) => part.length > 0);

  const firstWord = parts[0];
  if (firstWord === undefined) {
    return "جار مشارك";
  }

  if (parts.length === 1) {
    return firstWord;
  }

  const lastWord = parts[parts.length - 1];
  if (lastWord === undefined || lastWord.length === 0) {
    return firstWord;
  }

  // Skip the Arabic definite article so "محمد الخطيب" → "محمد خ." (not "ا.").
  const stem = lastWord.startsWith("ال") && lastWord.length > 2 ? lastWord.slice(2) : lastWord;
  const lastInitial = [...stem][0] ?? "";
  if (lastInitial.length === 0) {
    return firstWord;
  }

  return `${firstWord} ${lastInitial}.`;
}
