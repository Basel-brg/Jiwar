import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const READINESS_TIMEOUT_MS = 5000;

async function checkDatabaseWithTimeout(timeoutMs: number): Promise<void> {
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new Error("Database readiness timeout"));
    }, timeoutMs);
  });

  try {
    await Promise.race([prisma.$queryRaw`SELECT 1`, timeoutPromise]);
  } finally {
    if (timeoutHandle !== undefined) {
      clearTimeout(timeoutHandle);
    }
  }
}

export async function GET(): Promise<NextResponse> {
  try {
    await checkDatabaseWithTimeout(READINESS_TIMEOUT_MS);
    return NextResponse.json(
      {
        status: "ready",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const correlationId = randomUUID();
    const errorName = err instanceof Error ? err.name : "UnknownError";
    console.error(
      `[api/ready] Database readiness check failed (correlationId=${correlationId}, error=${errorName})`
    );

    return NextResponse.json(
      {
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "قاعدة البيانات غير جاهزة حالياً",
          correlationId,
        },
      },
      { status: 503 }
    );
  }
}
