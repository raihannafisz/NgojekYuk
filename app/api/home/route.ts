import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string })?.id;

    const [promos, tariffs, merchants] = await Promise.all([
      prisma.promo.findMany({
        where: { isActive: true, expiresAt: { gte: new Date() } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.tariffConfig.findMany(),
      prisma.merchant.findMany({
        where: { isOpen: true },
        take: 4,
        orderBy: { ratingAvg: "desc" },
      }),
    ]);

    let walletBalance = 0;
    let recentOrders: unknown[] = [];
    let activeOrder = null;

    if (userId) {
      const [wallet, orders, active] = await Promise.all([
        prisma.wallet.findUnique({ where: { userId } }),
        prisma.order.findMany({
          where: { customerId: userId },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            merchant: { select: { name: true } },
            driver: { select: { name: true } },
          },
        }),
        prisma.order.findFirst({
          where: {
            customerId: userId,
            status: { in: ["SEARCHING", "ACCEPTED", "PICKING_UP", "IN_PROGRESS"] },
          },
          orderBy: { createdAt: "desc" },
          include: {
            driver: {
              select: {
                name: true,
                driverProfile: { include: { vehicle: true } },
              },
            },
          },
        }),
      ]);

      walletBalance = wallet?.balance ?? 0;
      recentOrders = orders;
      activeOrder = active;
    }

    return NextResponse.json({
      walletBalance,
      promos,
      tariffs,
      merchants,
      recentOrders,
      activeOrder,
    });
  } catch (error) {
    console.error("Home API error:", error);
    return NextResponse.json({ error: "Gagal memuat data" }, { status: 500 });
  }
}
