import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const session = await getSessionUser();
    if (session === null) {
      return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }
    if (session.role === "ADMIN") {
      return Response.json({
        userId: session.userId,
        email: session.email,
        displayName: session.displayName,
        phone: session.phone,
        role: "ADMIN",
      });
    }
    if (session.role === "USER") {
      return Response.json({
        userId: session.userId,
        email: session.email,
        displayName: session.displayName,
        phone: session.phone,
        role: "USER",
      });
    }
    const supplier = await prisma.supplier.findUnique({
      where: { id: session.supplierId },
      select: { companyName: true },
    });
    return Response.json({
      userId: session.userId,
      email: session.email,
      displayName: session.displayName,
      phone: session.phone,
      role: "SUPPLIER",
      supplierId: session.supplierId,
      supplierStatus: session.supplierStatus,
      companyName: supplier?.companyName ?? null,
    });
  } catch {
    return Response.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
