import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ServiceType } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const { code, serviceType, subtotal } = (await req.json()) as {
      code: string;
      serviceType: ServiceType;
      subtotal: number;
    };

    const promo = await prisma.promo.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!promo || !promo.isActive || promo.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Kode promo tidak ditemukan atau sudah kedaluwarsa" },
        { status: 404 }
      );
    }

    if (promo.serviceType && promo.serviceType !== serviceType) {
      return NextResponse.json(
        { error: `Promo hanya berlaku untuk layanan ${promo.serviceType}` },
        { status: 400 }
      );
    }

    if (subtotal < promo.minOrder) {
      return NextResponse.json(
        { error: `Minimal transaksi Rp ${promo.minOrder.toLocaleString("id-ID")}` },
        { status: 400 }
      );
    }

    let discountAmount =
      promo.discountType === "PERCENT"
        ? Math.round((subtotal * promo.discountValue) / 100)
        : promo.discountValue;

    if (promo.maxDiscount) {
      discountAmount = Math.min(discountAmount, promo.maxDiscount);
    }

    return NextResponse.json({ promo, discountAmount });
  } catch {
    return NextResponse.json({ error: "Gagal memvalidasi promo" }, { status: 500 });
  }
}
