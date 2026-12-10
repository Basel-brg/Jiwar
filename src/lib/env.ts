import "server-only";
import { z } from "zod";

const ServerEnvSchema = z.object({
  DATABASE_URL: z.string().trim().min(1, "DATABASE_URL is required"),
  DATABASE_URL_UNPOOLED: z.string().trim().min(1).optional(),
  AUTH_SECRET: z
    .string()
    .trim()
    .min(32, "AUTH_SECRET must be at least 32 characters"),
  ADMIN_SEED_EMAIL: z.string().trim().email().optional(),
  ADMIN_SEED_PASSWORD: z.string().min(8).optional(),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .trim()
    .url("NEXT_PUBLIC_APP_URL must be a valid URL")
    .refine(
      (u) => !u.endsWith("/"),
      "NEXT_PUBLIC_APP_URL must not end with /"
    )
    .default("http://localhost:3000"),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z
    .string()
    .trim()
    .min(1)
    .default("jiwar-sy-2026"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedServerEnv: ServerEnv | null = null;

/**
 * Lazily parses and caches server environment variables.
 * Throws a fail-fast error listing invalid keys without exposing secret values.
 */
export function getServerEnv(): ServerEnv {
  if (cachedServerEnv !== null) {
    return cachedServerEnv;
  }

  const parsed = ServerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const invalidKeys = Array.from(
      new Set(
        parsed.error.issues
          .map((issue) => issue.path[0])
          .filter((key): key is string => typeof key === "string")
      )
    );

    const keyDetails = invalidKeys
      .map((key) => {
        const messages = parsed.error.issues
          .filter((issue) => issue.path[0] === key)
          .map((issue) => issue.message);
        return `${key}: ${messages.join(", ") || "invalid value"}`;
      })
      .join("; ");

    throw new Error(
      `Invalid server environment configuration for [${invalidKeys.join(", ")}]: ${keyDetails}`
    );
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}
