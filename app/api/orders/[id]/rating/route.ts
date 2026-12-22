import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ratingSchema } from "@/lib/validations";
import { WalletTxType } from "@prisma/client";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ratingSchema.safeParse({ ...body, orderId: params.id });
    if (!parsed.success) {
      return NextResponse.json({ error: "Rating tidak valid" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order || !order.driverId) {
      return NextResponse.json({ error: "Order atau driver tidak ditemukan" }, { status: 404 });
    }

    const rating = await prisma.$transaction(async (tx) => {
      const created = await tx.rating.create({
        data: {
          orderId: order.id,
          fromUserId: user.id!,
          toUserId: order.driverId!,
          stars: parsed.data.stars,
          tipAmount: parsed.data.tipAmount,
          comment: parsed.data.comment || null,
        },
      });

      if (parsed.data.tipAmount > 0) {
        const custWallet = await tx.wallet.findUnique({ where: { userId: user.id! } });
        const drvWallet = await tx.wallet.findUnique({ where: { userId: order.driverId! } });

        if (custWallet && custWallet.balance >= parsed.data.tipAmount) {
          await tx.wallet.update({
            where: { id: custWallet.id },
            data: { balance: { decrement: parsed.data.tipAmount } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: custWallet.id,
              type: WalletTxType.TIP,
              amount: -parsed.data.tipAmount,
              description: `Tip untuk driver (${order.orderCode})`,
              referenceId: order.id,
            },
          });
        }

        if (drvWallet) {
          await tx.wallet.update({
            where: { id: drvWallet.id },
            data: { balance: { increment: parsed.data.tipAmount } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: drvWallet.id,
              type: WalletTxType.TIP,
              amount: parsed.data.tipAmount,
              description: `Tip dari customer (${order.orderCode})`,
              referenceId: order.id,
            },
          });
        }
      }

      return created;
    });

    return NextResponse.json({ rating }, { status: 201 });
  } catch (error) {
    console.error("Rating POST error:", error);
    return NextResponse.json({ error: "Gagal menyimpan rating" }, { status: 500 });
  }
}
