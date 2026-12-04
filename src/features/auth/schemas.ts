import { z } from "zod";

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صالح").max(160),
    password: z.string().min(1, "أدخل كلمة المرور").max(128),
    redirect: z.string().trim().max(300).optional(),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;

export const registerUserSchema = z
  .object({
    displayName: z.string().trim().min(2, "الاسم يجب أن يكون حرفين على الأقل").max(60),
    email: z.string().trim().toLowerCase().email("أدخل بريداً إلكترونياً صالحاً").max(120),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX")),
    password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").max(128),
    redirect: z.string().trim().max(300).optional(),
  })
  .strict();

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

export const firebaseAuthSchema = z
  .object({
    idToken: z.string().trim().min(20),
    displayName: z.string().trim().min(2).max(60).optional(),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX"))
      .optional(),
    redirect: z.string().trim().max(300).optional(),
  })
  .strict();

export type FirebaseAuthInput = z.infer<typeof firebaseAuthSchema>;

export const authSessionResponseSchema = z.object({
  role: z.enum(["USER", "SUPPLIER", "ADMIN"]),
  redirectTo: z.string(),
});

export const authMeResponseSchema = z.object({
  userId: z.string(),
  email: z.string(),
  displayName: z.string().nullable(),
  phone: z.string().nullable().optional(),
  role: z.enum(["USER", "SUPPLIER", "ADMIN"]),
  supplierId: z.string().optional(),
  supplierStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
  companyName: z.string().nullable().optional(),
});

export type AuthMeUser = z.infer<typeof authMeResponseSchema>;

/** Same-origin relative path only: starts with "/" and not "//" or "/\". */
export function safeRedirectPath(value: string | undefined | null): string | null {
  if (value === undefined || value === null) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}
