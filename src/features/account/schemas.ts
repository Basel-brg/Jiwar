import { z } from "zod";
import { PoolStatusSchema } from "@/features/pools/schemas";

export const SYRIAN_MOBILE_RE = /^09\d{8}$/;

export const updateProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "الاسم قصير جداً")
      .max(60, "الاسم طويل جداً (60 حرفاً كحد أقصى)"),
    phone: z
      .string()
      .trim()
      .refine((v) => v.length === 0 || SYRIAN_MOBILE_RE.test(v), {
        message: "رقم الجوال يجب أن يكون بصيغة 09XXXXXXXX",
      }),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updateProfileResponseSchema = z.object({
  displayName: z.string().nullable(),
  phone: z.string().nullable(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "أدخل كلمة المرور الحالية").max(128),
    newPassword: z
      .string()
      .min(10, "كلمة المرور الجديدة 10 أحرف على الأقل")
      .max(128, "كلمة المرور طويلة جداً"),
  })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ["newPassword"],
    message: "كلمة المرور الجديدة يجب أن تختلف عن الحالية",
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const accountOverviewSchema = z.object({
  profile: z.object({
    email: z.string(),
    displayName: z.string().nullable(),
    phone: z.string().nullable(),
    role: z.enum(["USER", "SUPPLIER", "ADMIN"]),
    createdAt: z.string(),
    hasPassword: z.boolean(),
    providers: z.array(z.string()),
  }),
  stats: z.object({
    joinedPools: z.number(),
    activeJoins: z.number(),
    pickedUp: z.number(),
    createdPools: z.number(),
  }),
  createdPools: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      city: z.string(),
      neighborhood: z.string(),
      status: PoolStatusSchema,
      claimedUnits: z.number(),
      maxUnits: z.number(),
      createdAt: z.string(),
    })
  ),
});

export type AccountOverview = z.infer<typeof accountOverviewSchema>;
