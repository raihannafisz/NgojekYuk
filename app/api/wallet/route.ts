import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { topupSchema } from "@/lib/validations";
import { WalletTxType } from "@prisma/client";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId: user.id },
      include: {
        transactions: {
          orderBy: { createdAt: "desc" },
          take: 30,
        },
      },
    });

    return NextResponse.json({
      balance: wallet?.balance ?? 0,
      transactions: wallet?.transactions ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Gagal mengambil data wallet" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = topupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Nominal tidak valid" },
        { status: 400 }
      );
    }

    const wallet = await prisma.$transaction(async (tx) => {
      const existing = await tx.wallet.upsert({
        where: { userId: user.id! },
        update: { balance: { increment: parsed.data.amount } },
        create: { userId: user.id!, balance: parsed.data.amount },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: existing.id,
          type: WalletTxType.TOPUP,
          amount: parsed.data.amount,
          description: `Top Up via ${parsed.data.method}`,
        },
      });

      return existing;
    });

    return NextResponse.json({ balance: wallet.balance });
  } catch {
    return NextResponse.json({ error: "Top up gagal" }, { status: 500 });
  }
}
