import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { chatMessageSchema } from "@/lib/validations";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const messages = await prisma.chatMessage.findMany({
    where: { orderId: params.id },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });
  return NextResponse.json({ messages });
}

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
    const parsed = chatMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pesan tidak valid" },
        { status: 400 }
      );
    }

    const msg = await prisma.chatMessage.create({
      data: {
        orderId: params.id,
        senderId: user.id,
        message: parsed.data.message,
      },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });

    // Auto-reply from simulated driver for demo realism
    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (order?.isSimulated && order.driverId && user.id === order.customerId) {
      setTimeout(async () => {
        try {
          await prisma.chatMessage.create({
            data: {
              orderId: params.id,
              senderId: order.driverId!,
              message: "Baik Kak, saya segera meluncur ya! Mohon ditunggu.",
            },
          });
        } catch {
          // ignore
        }
      }, 900);
    }

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (error) {
    console.error("Chat POST error:", error);
    return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 500 });
  }
}
