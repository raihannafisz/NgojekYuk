import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } }
) {
  const merchant = await prisma.merchant.findUnique({
    where: { slug: params.slug },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: { category: "asc" },
      },
    },
  });

  if (!merchant) {
    return NextResponse.json({ error: "Resto tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ merchant });
}
