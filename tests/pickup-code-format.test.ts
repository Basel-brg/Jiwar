import { describe, expect, it } from "vitest";
import {
  PICKUP_CODE_ALPHABET,
  PICKUP_CODE_REGEX,
  generatePickupCode,
  isValidPickupCode,
  normalizePickupCode,
} from "@/lib/pickup-code";
import { pickupCodeSchema } from "@/lib/pickup-code-format";

describe("generatePickupCode (new format)", () => {
  it("is JW- plus 8 chars from the unambiguous alphabet", () => {
    for (let i = 0; i < 500; i += 1) {
      const code = generatePickupCode();
      expect(code).toMatch(/^JW-[2-9A-HJKMNP-TV-Z]{8}$/);
      expect(isValidPickupCode(code)).toBe(true);
      for (const ch of code.slice(3)) {
        expect(PICKUP_CODE_ALPHABET.includes(ch)).toBe(true);
      }
    }
  });
  it("never uses ambiguous characters", () => {
    expect(PICKUP_CODE_ALPHABET).not.toMatch(/[01ILOU]/);
    expect(PICKUP_CODE_ALPHABET).toHaveLength(30);
  });
  it("produces distinct codes in practice", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i += 1) seen.add(generatePickupCode());
    expect(seen.size).toBe(1000);
  });
});

describe("pickup code validation accepts legacy + new formats", () => {
  it("accepts legacy JW-NNNN", () => {
    expect(isValidPickupCode("JW-1234")).toBe(true);
    expect(PICKUP_CODE_REGEX.test("JW-0123")).toBe(true);
  });
  it("accepts new JW-XXXXXXXX", () => {
    expect(isValidPickupCode("JW-K7M2X9QA")).toBe(true);
  });
  it("rejects ambiguous chars, wrong lengths and bad prefixes", () => {
    expect(isValidPickupCode("JW-K7M2X9Q0")).toBe(false);
    expect(isValidPickupCode("JW-K7M2X9QI")).toBe(false);
    expect(isValidPickupCode("JW-K7M2X9Q")).toBe(false);
    expect(isValidPickupCode("JW-K7M2X9QAB")).toBe(false);
    expect(isValidPickupCode("JW-12345")).toBe(false);
    expect(isValidPickupCode("XX-K7M2X9QA")).toBe(false);
    expect(isValidPickupCode("jw-k7m2x9qa")).toBe(false);
  });
});

describe("normalizePickupCode", () => {
  it("trims, uppercases and keeps new-format codes", () => {
    expect(normalizePickupCode("  jw-k7m2x9qa ")).toBe("JW-K7M2X9QA");
  });
  it("auto-prefixes a bare new-format code", () => {
    expect(normalizePickupCode("k7m2x9qa")).toBe("JW-K7M2X9QA");
  });
  it("auto-prefixes a bare legacy code", () => {
    expect(normalizePickupCode("1234")).toBe("JW-1234");
  });
  it("leaves unrecognized input uppercased without prefix", () => {
    expect(normalizePickupCode("abc")).toBe("ABC");
  });
});

describe("pickupCodeSchema", () => {
  it("parses and normalizes both formats", () => {
    expect(pickupCodeSchema.parse(" jw-1234 ")).toBe("JW-1234");
    expect(pickupCodeSchema.parse("k7m2x9qa")).toBe("JW-K7M2X9QA");
  });
  it("rejects invalid codes", () => {
    expect(pickupCodeSchema.safeParse("JW-ZZ").success).toBe(false);
  });
});
