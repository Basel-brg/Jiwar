import { describe, expect, it } from "vitest";
import {
  buildNormalizedLocationKey,
  normalizeArabicLocation,
  normalizeArabicToken,
} from "@/lib/location";

describe("normalizeArabicToken", () => {
  it("treats 'حي الشهباء' and 'الشهباء' as equal", () => {
    expect(normalizeArabicToken("حي الشهباء")).toBe(normalizeArabicToken("الشهباء"));
  });

  it("unifies hamza variants", () => {
    const a = normalizeArabicToken("أحمد");
    expect(normalizeArabicToken("إحمد")).toBe(a);
    expect(normalizeArabicToken("آحمد")).toBe(a);
    expect(normalizeArabicToken("احمد")).toBe(a);
  });

  it("unifies taa marbuta with haa", () => {
    expect(normalizeArabicToken("الحمدانية")).toBe(normalizeArabicToken("الحمدانيه"));
  });

  it("unifies alef maqsura with yaa", () => {
    expect(normalizeArabicToken("الهدى")).toBe(normalizeArabicToken("الهدي"));
  });

  it("strips tashkeel and tatweel", () => {
    expect(normalizeArabicToken("الشَّهْبَاء")).toBe(normalizeArabicToken("الشهباء"));
    expect(normalizeArabicToken("الشهـــباء")).toBe(normalizeArabicToken("الشهباء"));
  });

  it("collapses extra spaces and dashes", () => {
    expect(normalizeArabicToken("  حلب   الجديدة ")).toBe(normalizeArabicToken("حلب الجديدة"));
    expect(normalizeArabicToken("حلب-الجديدة")).toBe(normalizeArabicToken("حلب الجديدة"));
  });

  it("strips prefixes حارة / منطقة / شارع", () => {
    const base = normalizeArabicToken("الأندلس");
    expect(normalizeArabicToken("حارة الأندلس")).toBe(base);
    expect(normalizeArabicToken("منطقة الأندلس")).toBe(base);
    expect(normalizeArabicToken("شارع الأندلس")).toBe(base);
  });

  it("returns empty string for empty or prefix-only input", () => {
    expect(normalizeArabicToken("   ")).toBe("");
  });

  it("distinguishes different neighborhoods", () => {
    expect(normalizeArabicToken("الشهباء")).not.toBe(normalizeArabicToken("الأندلس"));
  });
});

describe("normalizeArabicLocation / key", () => {
  it("produces same key for variants of the same location", () => {
    expect(buildNormalizedLocationKey("حلب", "حي الشهباء")).toBe(
      buildNormalizedLocationKey(" حلب ", "الشهباء")
    );
  });

  it("produces different keys for the same neighborhood in different cities", () => {
    expect(buildNormalizedLocationKey("حلب", "الشهباء")).not.toBe(
      buildNormalizedLocationKey("دمشق", "الشهباء")
    );
  });

  it("produces different keys for different neighborhoods", () => {
    expect(buildNormalizedLocationKey("حلب", "الشهباء")).not.toBe(
      buildNormalizedLocationKey("حلب", "الأندلس")
    );
  });

  it("returns normalized parts and a city::neighborhood key", () => {
    const r = normalizeArabicLocation("حلب", "حي الشهباء");
    expect(r.normalizedLocationKey).toBe(`${r.normalizedCity}::${r.normalizedNeighborhood}`);
  });
});
