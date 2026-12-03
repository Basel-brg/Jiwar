import { NextResponse } from "next/server";
import { authErrorResponse, requireAnyAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculatePoolPricing } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const session = await requireAnyAuth();

    const [participations, createdPools] = await Promise.all([
      prisma.participation.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          neighborName: true,
          units: true,
          pickupCode: true,
          isPickedUp: true,
          pickedUpAt: true,
          createdAt: true,
          pool: {
            select: {
              id: true,
              slug: true,
              title: true,
              category: true,
              unitLabel: true,
              city: true,
              neighborhood: true,
              pickupPoint: true,
              pickupWindow: true,
              imageUrl: true,
              basePriceCents: true,
              maxUnits: true,
              claimedUnits: true,
              status: true,
              expiresAt: true,
              supplier: { select: { companyName: true } },
              tiers: {
                select: { id: true, minUnits: true, priceCents: true },
                orderBy: { minUnits: "asc" },
              },
              statusLogs: {
                select: {
                  id: true,
                  fromStatus: true,
                  toStatus: true,
                  note: true,
                  createdAt: true,
                },
                orderBy: { createdAt: "desc" },
                take: 6,
              },
            },
          },
        },
      }),
      prisma.pool.findMany({
        where: { creatorId: session.userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          unitLabel: true,
          city: true,
          neighborhood: true,
          pickupPoint: true,
          pickupWindow: true,
          imageUrl: true,
          basePriceCents: true,
          maxUnits: true,
          claimedUnits: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          supplier: { select: { companyName: true } },
          tiers: {
            select: { id: true, minUnits: true, priceCents: true },
            orderBy: { minUnits: "asc" },
          },
          statusLogs: {
            select: {
              id: true,
              fromStatus: true,
              toStatus: true,
              note: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: 6,
          },
        },
      }),
    ]);

    return NextResponse.json({
      user: {
        userId: session.userId,
        email: session.email,
        displayName: session.displayName,
        phone: session.phone,
        role: session.role,
      },
      participations: participations.map((item) => {
        const pricing = calculatePoolPricing(
          item.pool.basePriceCents,
          item.pool.tiers,
          item.pool.claimedUnits
        );
        return {
          id: item.id,
          neighborName: item.neighborName,
          units: item.units,
          pickupCode: item.pickupCode,
          isPickedUp: item.isPickedUp,
          pickedUpAt: item.pickedUpAt ? item.pickedUpAt.toISOString() : null,
          createdAt: item.createdAt.toISOString(),
          unitPriceCents: pricing.activePriceCents,
          totalPriceCents: pricing.activePriceCents * item.units,
          pool: {
            id: item.pool.id,
            slug: item.pool.slug,
            title: item.pool.title,
            category: item.pool.category,
            unitLabel: item.pool.unitLabel,
            city: item.pool.city,
            neighborhood: item.pool.neighborhood,
            pickupPoint: item.pool.pickupPoint,
            pickupWindow: item.pool.pickupWindow,
            imageUrl: item.pool.imageUrl,
            maxUnits: item.pool.maxUnits,
            claimedUnits: item.pool.claimedUnits,
            status: item.pool.status,
            expiresAt: item.pool.expiresAt.toISOString(),
            supplierName: item.pool.supplier.companyName,
            statusLogs: item.pool.statusLogs.map((log) => ({
              id: log.id,
              fromStatus: log.fromStatus,
              toStatus: log.toStatus,
              note: log.note,
              createdAt: log.createdAt.toISOString(),
            })),
          },
        };
      }),
      createdPools: createdPools.map((pool) => {
        const pricing = calculatePoolPricing(
          pool.basePriceCents,
          pool.tiers,
          pool.claimedUnits
        );
        return {
          id: pool.id,
          slug: pool.slug,
          title: pool.title,
          category: pool.category,
          unitLabel: pool.unitLabel,
          city: pool.city,
          neighborhood: pool.neighborhood,
          pickupPoint: pool.pickupPoint,
          pickupWindow: pool.pickupWindow,
          imageUrl: pool.imageUrl,
          maxUnits: pool.maxUnits,
          claimedUnits: pool.claimedUnits,
          status: pool.status,
          expiresAt: pool.expiresAt.toISOString(),
          createdAt: pool.createdAt.toISOString(),
          supplierName: pool.supplier.companyName,
          activePriceCents: pricing.activePriceCents,
          statusLogs: pool.statusLogs.map((log) => ({
            id: log.id,
            fromStatus: log.fromStatus,
            toStatus: log.toStatus,
            note: log.note,
            createdAt: log.createdAt.toISOString(),
          })),
        };
      }),
    });
  } catch (error: unknown) {
    const authResp = authErrorResponse(error);
    if (authResp !== null) return authResp;
    return NextResponse.json({ error: "تعذّر تحميل طلباتك حالياً" }, { status: 500 });
  }
}
