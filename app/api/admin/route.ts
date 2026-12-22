import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DiscountType, ServiceType } from "@prisma/client";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || user.role !== "ADMIN") return null;
  return user;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [
    totalOrders,
    completedOrders,
    activeDriversCount,
    liveOrders,
    drivers,
    users,
    merchants,
    tariffs,
    promos,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.findMany({
      where: { status: "COMPLETED" },
      select: { totalFare: true },
    }),
    prisma.driverProfile.count({ where: { isOnline: true, isVerified: true } }),
    prisma.order.findMany({
      where: { status: { in: ["SEARCHING", "ACCEPTED", "PICKING_UP", "IN_PROGRESS"] } },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        driver: { select: { name: true } },
      },
      take: 15,
    }),
    prisma.driverProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isActive: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.merchant.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.tariffConfig.findMany(),
    prisma.promo.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const totalRevenue = completedOrders.reduce((s, o) => s + o.totalFare, 0);

  return NextResponse.json({
    stats: {
      totalOrders,
      totalRevenue,
      activeDriversCount,
      liveOrdersCount: liveOrders.length,
    },
    liveOrders,
    drivers,
    users,
    merchants,
    tariffs,
    promos,
  });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { action } = body as { action: string };

  if (action === "VERIFY_DRIVER") {
    const updated = await prisma.driverProfile.update({
      where: { id: body.driverProfileId },
      data: { isVerified: body.isVerified },
    });
    return NextResponse.json({ updated });
  }

  if (action === "TOGGLE_USER") {
    const updated = await prisma.user.update({
      where: { id: body.userId },
      data: { isActive: body.isActive },
    });
    return NextResponse.json({ updated });
  }

  if (action === "UPDATE_TARIFF") {
    const updated = await prisma.tariffConfig.update({
      where: { serviceType: body.serviceType as ServiceType },
      data: {
        baseFare: Number(body.baseFare),
        perKmFare: Number(body.perKmFare),
        surgeMultiplier: Number(body.surgeMultiplier),
      },
    });
    return NextResponse.json({ updated });
  }

  if (action === "TOGGLE_PROMO") {
    const updated = await prisma.promo.update({
      where: { id: body.promoId },
      data: { isActive: body.isActive },
    });
    return NextResponse.json({ updated });
  }

  if (action === "TOGGLE_MERCHANT") {
    const updated = await prisma.merchant.update({
      where: { id: body.merchantId },
      data: { isOpen: body.isOpen },
    });
    return NextResponse.json({ updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + 1);

  const promo = await prisma.promo.create({
    data: {
      code: String(body.code).toUpperCase().trim(),
      title: body.title,
      description: body.description || "Promo spesial admin",
      discountType: (body.discountType as DiscountType) || "FIXED",
      discountValue: Number(body.discountValue),
      minOrder: Number(body.minOrder || 0),
      expiresAt,
    },
  });

  return NextResponse.json({ promo }, { status: 201 });
}
