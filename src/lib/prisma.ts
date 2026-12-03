import "server-only";
import { PrismaClient } from "@prisma/client";
import { getServerEnv } from "@/lib/env";

declare global {
  var __jiwarPrisma: PrismaClient | undefined;
}

function createPrismaClient(nodeEnv: "development" | "production" | "test"): PrismaClient {
  return new PrismaClient({
    log: nodeEnv === "development" ? ["warn", "error"] : ["error"],
  });
}

const env = getServerEnv();

export const prisma: PrismaClient =
  globalThis.__jiwarPrisma ?? createPrismaClient(env.NODE_ENV);

if (env.NODE_ENV !== "production") {
  globalThis.__jiwarPrisma = prisma;
}
