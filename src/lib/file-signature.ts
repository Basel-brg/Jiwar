/**
 * Magic-byte detection for uploaded legal documents (client + server safe, no Node APIs).
 * Supports PDF (`%PDF-`), PNG (`89 50 4E 47 0D 0A 1A 0A`) and JPEG (`FF D8 FF`).
 */

export type DetectedDocMime = "application/pdf" | "image/png" | "image/jpeg";

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const JPEG_MAGIC = [0xff, 0xd8, 0xff] as const;

function startsWith(bytes: ArrayLike<number>, magic: readonly number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((value, i) => bytes[i] === value);
}

/** Returns the MIME type implied by the leading bytes, or null when unrecognized. */
export function detectMimeFromBytes(bytes: ArrayLike<number>): DetectedDocMime | null {
  if (startsWith(bytes, PDF_MAGIC)) return "application/pdf";
  if (startsWith(bytes, PNG_MAGIC)) return "image/png";
  if (startsWith(bytes, JPEG_MAGIC)) return "image/jpeg";
  return null;
}

/** Decodes only the first bytes (up to 12) of a base64 payload; null if it is not valid base64. */
export function decodeBase64Header(base64: string): Uint8Array | null {
  const head = base64.slice(0, 16);
  if (head.length < 4) return null;
  try {
    const binary = atob(head);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** True when the base64 payload's magic bytes match the declared MIME type. */
export function base64MatchesMime(base64: string, mime: string): boolean {
  const header = decodeBase64Header(base64);
  if (header === null) return false;
  return detectMimeFromBytes(header) === mime;
}
