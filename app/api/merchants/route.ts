import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";

  const merchants = await prisma.merchant.findMany({
    where: {
      ...(category && category !== "Semua" ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { category: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { ratingAvg: "desc" },
  });

  return NextResponse.json({ merchants });
}
