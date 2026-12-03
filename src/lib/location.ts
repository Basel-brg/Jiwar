const NEIGHBORHOOD_PREFIXES = [
  /^حي\s+/u,
  /^حارة\s+/u,
  /^حاره\s+/u,
  /^منطقة\s+/u,
  /^منطقه\s+/u,
  /^شارع\s+/u,
];

export interface NormalizedArabicLocation {
  normalizedCity: string;
  normalizedNeighborhood: string;
  normalizedLocationKey: string;
}

/**
 * Normalizes Arabic city/neighborhood tokens for consistent duplicate-pool detection
 * across tashkeel, alef/taa marbuta/alef maqsura variants, prefixes, and definite articles.
 */
export function normalizeArabicToken(raw: string): string {
  let cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "") // strip tashkeel & tatweel
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ة/gu, "ه")
    .replace(/ى/gu, "ي")
    .replace(/[-_،,]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

  let prefixRemoved = true;
  while (prefixRemoved) {
    prefixRemoved = false;
    for (const prefix of NEIGHBORHOOD_PREFIXES) {
      const next = cleaned.replace(prefix, "").trim();
      if (next !== cleaned) {
        cleaned = next;
        prefixRemoved = true;
      }
    }
  }

  if (cleaned.length === 0) {
    return "";
  }

  const normalizedWords = cleaned
    .split(" ")
    .filter((word) => word.length > 0)
    .map((word) => {
      if (word.startsWith("ال") && word.length >= 5) {
        return word.slice(2);
      }
      return word;
    });

  return normalizedWords.join(" ").trim();
}

/**
 * Normalizes city and neighborhood together into canonical tokens and lookup key.
 */
export function normalizeArabicLocation(
  city: string,
  neighborhood: string
): NormalizedArabicLocation {
  const normalizedCity = normalizeArabicToken(city);
  const normalizedNeighborhood = normalizeArabicToken(neighborhood);
  return {
    normalizedCity,
    normalizedNeighborhood,
    normalizedLocationKey: `${normalizedCity}::${normalizedNeighborhood}`,
  };
}

export function buildNormalizedLocationKey(
  city: string,
  neighborhood: string
): string {
  return normalizeArabicLocation(city, neighborhood).normalizedLocationKey;
}
