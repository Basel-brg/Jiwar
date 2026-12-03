import { z } from "zod";

export const ALLOWED_DOC_MIME = ["application/pdf", "image/jpeg", "image/png"] as const;
export type AllowedDocMime = (typeof ALLOWED_DOC_MIME)[number];

export const MAX_DOC_BYTES = 2 * 1024 * 1024;

export const SYRIAN_CITIES = [
  "دمشق",
  "حلب",
  "حمص",
  "حماة",
  "اللاذقية",
  "طرطوس",
  "درعا",
  "السويداء",
  "دير الزور",
  "الرقة",
  "الحسكة",
  "إدلب",
  "القنيطرة",
  "ريف دمشق",
] as const;

export const DOC_TYPES = ["COMMERCIAL_REGISTRY", "OPERATING_LICENSE", "TAX_ID"] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  COMMERCIAL_REGISTRY: "السجل التجاري",
  OPERATING_LICENSE: "رخصة مزاولة المهنة",
  TAX_ID: "الرقم الضريبي",
};

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/** Decoded byte length computed from the base64 text itself (never trust a client-sent size). */
export function base64DecodedBytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/** Splits a data URL into its mime + base64 payload; null when malformed. */
export function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(dataUrl);
  if (match === null) return null;
  const mime = match[1];
  const base64 = match[2];
  if (mime === undefined || base64 === undefined) return null;
  return { mime, base64 };
}

export const legalDocumentInputSchema = z
  .object({
    docType: z.enum(DOC_TYPES),
    title: z.string().trim().min(2, "عنوان المستند قصير جداً").max(120, "عنوان المستند طويل جداً"),
    fileDataUrl: z.string().min(32, "الملف مفقود").max(3_000_000, "حجم الملف يتجاوز الحد المسموح"),
    mimeType: z.enum(ALLOWED_DOC_MIME, { message: "نوع الملف غير مسموح (PDF أو JPG أو PNG فقط)" }),
    fileSizeBytes: z.number().int().positive().max(MAX_DOC_BYTES, "حجم الملف يتجاوز 2 ميغابايت"),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const parsed = parseDataUrl(doc.fileDataUrl);
    if (parsed === null || parsed.mime !== doc.mimeType) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "صيغة الملف لا تطابق نوعه المعلن" });
      return;
    }
    if (!BASE64_RE.test(parsed.base64) || parsed.base64.length % 4 !== 0) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "محتوى الملف غير صالح" });
      return;
    }
    if (base64DecodedBytes(parsed.base64) > MAX_DOC_BYTES) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "حجم الملف يتجاوز 2 ميغابايت" });
    }
  });

export type LegalDocumentInput = z.infer<typeof legalDocumentInputSchema>;

export const registerSupplierSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صالح").max(160),
    password: z.string().min(10, "كلمة المرور 10 أحرف على الأقل").max(128, "كلمة المرور طويلة جداً"),
    companyName: z.string().trim().min(2, "اسم المنشأة قصير جداً").max(120),
    contactName: z.string().trim().min(2, "اسم المسؤول قصير جداً").max(120),
    phone: z.string().trim().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون بصيغة 09XXXXXXXX"),
    citiesCovered: z.array(z.enum(SYRIAN_CITIES)).min(1, "اختر مدينة واحدة على الأقل").max(10, "10 مدن كحد أقصى"),
    bio: z.string().trim().min(20, "اكتب نبذة لا تقل عن 20 حرفاً").max(800, "النبذة طويلة جداً"),
    documents: z.array(legalDocumentInputSchema).min(1, "ارفع السجل التجاري على الأقل").max(3),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.documents.some((d) => d.docType === "COMMERCIAL_REGISTRY")) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "السجل التجاري مطلوب" });
    }
    const types = new Set(value.documents.map((d) => d.docType));
    if (types.size !== value.documents.length) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "لا يمكن رفع نفس نوع المستند مرتين" });
    }
    if (new Set(value.citiesCovered).size !== value.citiesCovered.length) {
      ctx.addIssue({ code: "custom", path: ["citiesCovered"], message: "مدن مكررة" });
    }
  });

export type RegisterSupplierInput = z.infer<typeof registerSupplierSchema>;

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صالح").max(160),
    password: z.string().min(1, "أدخل كلمة المرور").max(128),
    redirect: z.string().trim().max(300).optional(),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;

/** Same-origin relative path only: starts with "/" and not "//" or "/\". */
export function safeRedirectPath(value: string | undefined | null): string | null {
  if (value === undefined || value === null) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}
