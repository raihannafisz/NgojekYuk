import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createOrderSchema } from "@/lib/validations";
import { generateOrderCode } from "@/lib/utils";
import { OrderStatus, ServiceType, WalletTxType } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string; role?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");

    const where =
      user.role === "ADMIN"
        ? {}
        : user.role === "DRIVER"
        ? { driverId: user.id }
        : { customerId: user.id };

    const orders = await prisma.order.findMany({
      where: {
        ...where,
        ...(statusFilter ? { status: statusFilter as OrderStatus } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
            driverProfile: { include: { vehicle: true } },
          },
        },
        merchant: { select: { id: true, name: true, address: true } },
        rating: true,
      },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET orders error:", error);
    return NextResponse.json({ error: "Gagal mengambil pesanan" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Fetch tariff config
    const tariff = await prisma.tariffConfig.findUnique({
      where: { serviceType: data.serviceType as ServiceType },
    });

    const baseFare = tariff?.baseFare ?? 6000;
    const perKmFare = tariff?.perKmFare ?? 2500;
    const minFare = tariff?.minFare ?? 8000;
    const surgeMultiplier = tariff?.surgeMultiplier ?? 1.0;

    const rawDistanceFare = Math.round(data.distanceKm * perKmFare);
    const deliveryFare = Math.max(
      minFare,
      Math.round((baseFare + rawDistanceFare) * surgeMultiplier)
    );

    // Food items calculation
    let itemsSubtotal = 0;
    const resolvedItems: {
      menuItemId: string;
      name: string;
      price: number;
      quantity: number;
      notes?: string;
    }[] = [];

    if (data.serviceType === "FOOD" && data.items && data.items.length > 0) {
      const menuIds = data.items.map((i) => i.menuItemId);
      const menuRecords = await prisma.menuItem.findMany({
        where: { id: { in: menuIds } },
      });

      for (const item of data.items) {
        const menu = menuRecords.find((m) => m.id === item.menuItemId);
        if (!menu) continue;
        itemsSubtotal += menu.price * item.quantity;
        resolvedItems.push({
          menuItemId: menu.id,
          name: menu.name,
          price: menu.price,
          quantity: item.quantity,
          notes: item.notes,
        });
      }
    }

    const grossTotal = deliveryFare + itemsSubtotal;
    let discountAmount = 0;

    if (data.promoCode) {
      const promo = await prisma.promo.findUnique({
        where: { code: data.promoCode.toUpperCase() },
      });
      if (
        promo &&
        promo.isActive &&
        promo.expiresAt >= new Date() &&
        grossTotal >= promo.minOrder &&
        (!promo.serviceType || promo.serviceType === data.serviceType)
      ) {
        if (promo.discountType === "PERCENT") {
          discountAmount = Math.round((grossTotal * promo.discountValue) / 100);
          if (promo.maxDiscount) {
            discountAmount = Math.min(discountAmount, promo.maxDiscount);
          }
        } else {
          discountAmount = promo.discountValue;
        }
      }
    }

    const totalFare = Math.max(0, grossTotal - discountAmount);

    // Wallet payment check & atomic creation
    const order = await prisma.$transaction(async (tx) => {
      if (data.paymentMethod === "WALLET") {
        const wallet = await tx.wallet.findUnique({ where: { userId: user.id! } });
        if (!wallet || wallet.balance < totalFare) {
          throw new Error("INSUFFICIENT_BALANCE");
        }
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: totalFare } },
        });
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: WalletTxType.PAYMENT,
            amount: -totalFare,
            description: `Pembayaran layanan ${data.serviceType}`,
          },
        });
      }

      return tx.order.create({
        data: {
          orderCode: generateOrderCode(),
          customerId: user.id!,
          merchantId: data.merchantId || null,
          serviceType: data.serviceType as ServiceType,
          status: OrderStatus.SEARCHING,
          paymentMethod: data.paymentMethod,
          pickupAddress: data.pickupAddress,
          pickupLat: data.pickupLat,
          pickupLng: data.pickupLng,
          dropoffAddress: data.dropoffAddress,
          dropoffLat: data.dropoffLat,
          dropoffLng: data.dropoffLng,
          distanceKm: data.distanceKm,
          durationMin: data.durationMin,
          baseFare,
          distanceFare: rawDistanceFare,
          surgeMultiplier,
          discountAmount,
          totalFare,
          promoCode: data.promoCode || null,
          notes: data.notes || null,
          packageDetails: data.packageDetails || null,
          routeGeometry: data.routeGeometry || null,
          isSimulated: data.isSimulated ?? true,
          statusLogs: {
            create: {
              status: OrderStatus.SEARCHING,
              note: "Mencari driver terdekat di sekitar lokasi jemput",
            },
          },
          ...(resolvedItems.length > 0
            ? {
                items: {
                  create: resolvedItems,
                },
              }
            : {}),
        },
      });
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        { error: "Saldo Wallet tidak mencukupi. Silakan top up atau pilih Tunai." },
        { status: 400 }
      );
    }
    console.error("POST order error:", error);
    return NextResponse.json({ error: "Gagal membuat pesanan" }, { status: 500 });
  }
}
