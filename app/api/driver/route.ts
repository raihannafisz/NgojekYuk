import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string; role?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.driverProfile.findUnique({
      where: { userId: user.id },
      include: { vehicle: true, user: { select: { name: true, phone: true } } },
    });

    if (!profile) {
      return NextResponse.json({ error: "Profil driver tidak ditemukan" }, { status: 404 });
    }

    const activeOrder = await prisma.order.findFirst({
      where: {
        driverId: user.id,
        status: { in: ["ACCEPTED", "PICKING_UP", "IN_PROGRESS"] },
      },
      include: {
        customer: { select: { name: true, phone: true } },
        merchant: { select: { name: true, address: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Incoming orders matching vehicle type (if online & no active order)
    let incomingOrder = null;
    if (profile.isOnline && profile.isVerified && !activeOrder) {
      const allowedServices =
        profile.vehicle?.type === "CAR"
          ? ["RIDE_CAR"]
          : ["RIDE_BIKE", "FOOD", "SEND"];

      incomingOrder = await prisma.order.findFirst({
        where: {
          status: "SEARCHING",
          driverId: null,
          serviceType: { in: allowedServices as never[] },
        },
        include: {
          customer: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    const completedOrders = await prisma.order.findMany({
      where: { driverId: user.id, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, orderCode: true, totalFare: true, serviceType: true, dropoffAddress: true, createdAt: true },
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEarnings = completedOrders
      .filter((o) => o.createdAt >= todayStart)
      .reduce((acc, o) => acc + Math.round(o.totalFare * 0.85), 0);

    const totalEarnings = completedOrders.reduce(
      (acc, o) => acc + Math.round(o.totalFare * 0.85),
      0
    );

    // 7-day chart buckets
    const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const weeklyChart = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const dayLabel = days[d.getDay()];
      const daySum = completedOrders
        .filter((o) => {
          const od = new Date(o.createdAt);
          return (
            od.getDate() === d.getDate() &&
            od.getMonth() === d.getMonth() &&
            od.getFullYear() === d.getFullYear()
          );
        })
        .reduce((acc, o) => acc + Math.round(o.totalFare * 0.85), 0);
      return { day: dayLabel, amount: daySum };
    });

    return NextResponse.json({
      profile,
      activeOrder,
      incomingOrder,
      todayEarnings,
      totalEarnings,
      weeklyChart,
      recentTrips: completedOrders,
    });
  } catch (error) {
    console.error("Driver GET error:", error);
    return NextResponse.json({ error: "Gagal memuat dashboard driver" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { isOnline, lat, lng } = body as {
      isOnline?: boolean;
      lat?: number;
      lng?: number;
    };

    const updated = await prisma.driverProfile.update({
      where: { userId: user.id },
      data: {
        ...(typeof isOnline === "boolean" ? { isOnline } : {}),
        ...(typeof lat === "number" ? { currentLat: lat } : {}),
        ...(typeof lng === "number" ? { currentLng: lng } : {}),
      },
    });

    return NextResponse.json({ profile: updated });
  } catch {
    return NextResponse.json({ error: "Gagal update status driver" }, { status: 500 });
  }
}
