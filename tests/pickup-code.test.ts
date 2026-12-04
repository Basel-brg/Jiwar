import { describe, expect, it } from "vitest";
import {
  abbreviateNeighborName,
  generatePickupCode,
  isValidPickupCode,
  maskPhone,
  normalizePickupCode,
} from "@/lib/pickup-code";

describe("generatePickupCode", () => {
  it("always matches JW-XXXXXXXX (unambiguous alphabet) over 200 iterations", () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generatePickupCode();
      expect(code).toMatch(/^JW-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/);
      expect(isValidPickupCode(code)).toBe(true);
    }
  });
});

describe("normalizePickupCode", () => {
  it("uppercases and trims", () => {
    expect(normalizePickupCode("  jw-1234 ")).toBe("JW-1234");
  });
  it("prefixes bare 4 digits", () => {
    expect(normalizePickupCode("1234")).toBe("JW-1234");
  });
  it("leaves other input untouched (uppercased)", () => {
    expect(normalizePickupCode("12345")).toBe("12345");
  });
});

describe("isValidPickupCode", () => {
  it("accepts valid and rejects invalid", () => {
    expect(isValidPickupCode("JW-0123")).toBe(true);
    expect(isValidPickupCode("jw-1234")).toBe(false);
    expect(isValidPickupCode("JW-123")).toBe(false);
    expect(isValidPickupCode("JW-12345")).toBe(false);
    expect(isValidPickupCode("XX-1234")).toBe(false);
    expect(isValidPickupCode("")).toBe(false);
  });
});

describe("maskPhone", () => {
  it("masks the middle", () => {
    expect(maskPhone("0944555123")).toBe("0944***123");
  });
  it("ignores spaces and dashes", () => {
    expect(maskPhone("0944 555-123")).toBe("0944***123");
  });
  it("returns *** for short input", () => {
    expect(maskPhone("12345")).toBe("***");
    expect(maskPhone("")).toBe("***");
  });
  it("never contains the full number", () => {
    expect(maskPhone("0944555123")).not.toContain("555");
  });
});

describe("abbreviateNeighborName", () => {
  it("returns first name plus last initial", () => {
    expect(abbreviateNeighborName("محمد أحمد خطيب")).toBe("محمد خ.");
  });
  // Known src/lib bug (reported, not weakened): a family name with the definite
  // article "ال" yields the initial "ا." instead of the real first letter.
  it("skips the definite article in the last name initial", () => {
    expect(abbreviateNeighborName("محمد الخطيب")).toBe("محمد خ.");
  });
  it("returns single name as is", () => {
    expect(abbreviateNeighborName("سارة")).toBe("سارة");
  });
  it("falls back for empty input", () => {
    expect(abbreviateNeighborName("   ")).toBe("جار مشارك");
  });
  it("collapses extra whitespace", () => {
    expect(abbreviateNeighborName("  ليلى    حسن ")).toBe("ليلى ح.");
  });
});
