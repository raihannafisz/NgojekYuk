import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderStatus, WalletTxType } from "@prisma/client";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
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
        merchant: true,
        items: true,
        statusLogs: { orderBy: { createdAt: "asc" } },
        rating: true,
        chatMessages: {
          orderBy: { createdAt: "asc" },
          include: { sender: { select: { id: true, name: true, role: true } } },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("GET order detail error:", error);
    return NextResponse.json({ error: "Gagal memuat detail pesanan" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string; role?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { status, note } = body as { status: OrderStatus; note?: string };

    const existing = await prisma.order.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: Record<string, unknown> = {
        status,
        statusLogs: {
          create: {
            status,
            note: note || `Status diperbarui menjadi ${status}`,
          },
        },
      };

      // Driver accepting order
      if (status === "ACCEPTED" && user.role === "DRIVER" && !existing.driverId) {
        updateData.driverId = user.id;
        updateData.isSimulated = false;
      }

      // Refund wallet if cancelled and paid via WALLET
      if (
        status === "CANCELLED" &&
        existing.status !== "CANCELLED" &&
        existing.paymentMethod === "WALLET"
      ) {
        const wallet = await tx.wallet.findUnique({
          where: { userId: existing.customerId },
        });
        if (wallet) {
          await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { increment: existing.totalFare } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: WalletTxType.REFUND,
              amount: existing.totalFare,
              description: `Refund pembatalan ${existing.orderCode}`,
              referenceId: existing.id,
            },
          });
        }
      }

      // Credit driver wallet when completed manually
      if (status === "COMPLETED" && existing.status !== "COMPLETED" && existing.driverId) {
        const driverWallet = await tx.wallet.findUnique({
          where: { userId: existing.driverId },
        });
        if (driverWallet) {
          const earning = Math.round(existing.totalFare * 0.85);
          await tx.wallet.update({
            where: { id: driverWallet.id },
            data: { balance: { increment: earning } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: driverWallet.id,
              type: WalletTxType.EARNING,
              amount: earning,
              description: `Pendapatan order ${existing.orderCode}`,
              referenceId: existing.id,
            },
          });
        }
        await tx.driverProfile.update({
          where: { userId: existing.driverId },
          data: { totalTrips: { increment: 1 } },
        });
      }

      return tx.order.update({
        where: { id: params.id },
        data: updateData,
        include: {
          driver: {
            select: {
              id: true,
              name: true,
              phone: true,
              driverProfile: { include: { vehicle: true } },
            },
          },
          statusLogs: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("PATCH order error:", error);
    return NextResponse.json({ error: "Gagal memperbarui pesanan" }, { status: 500 });
  }
}
