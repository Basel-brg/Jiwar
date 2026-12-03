const NEIGHBORHOOD_PREFIXES = [
  /^حي\s+/u,
  /^حارة\s+/u,
  /^حاره\s+/u,
  /^منطقة\s+/u,
  /^منطقه\s+/u,
  /^شارع\s+/u,
];

export function normalizeArabicToken(raw: string): string {
  let cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "") // strip tashkeel & tatweel
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ة/gu, "ه")
    .replace(/ى/gu, "ي")
    .replace(/\s+/gu, " ");

  for (const prefix of NEIGHBORHOOD_PREFIXES) {
    cleaned = cleaned.replace(prefix, "");
  }

  return cleaned.trim();
}

export function buildNormalizedLocationKey(city: string, neighborhood: string): string {
  return `${normalizeArabicToken(city)}::${normalizeArabicToken(neighborhood)}`;
}
