import { randomInt } from "node:crypto";
import { PICKUP_CODE_ALPHABET, PICKUP_CODE_LENGTH } from "./pickup-code-format";

export {
  PICKUP_CODE_ALPHABET,
  PICKUP_CODE_LENGTH,
  PICKUP_CODE_PLACEHOLDER,
  PICKUP_CODE_REGEX,
  isValidPickupCode,
  normalizePickupCode,
} from "./pickup-code-format";

/**
 * Generates a cryptographically random pickup code: `JW-` + 8 chars from an unambiguous alphabet.
 */
export function generatePickupCode(): string {
  let body = "";
  for (let i = 0; i < PICKUP_CODE_LENGTH; i += 1) {
    body += PICKUP_CODE_ALPHABET.charAt(randomInt(0, PICKUP_CODE_ALPHABET.length));
  }
  return `JW-${body}`;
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
