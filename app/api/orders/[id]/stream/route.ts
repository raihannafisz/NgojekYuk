import { prisma } from "@/lib/prisma";
import { tickSimulatedOrder } from "@/lib/simulation";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const sendSnapshot = async () => {
        if (closed) return;
        try {
          await tickSimulatedOrder(params.id);

          const order = await prisma.order.findUnique({
            where: { id: params.id },
            include: {
              driver: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  driverProfile: {
                    include: { vehicle: true },
                  },
                },
              },
              statusLogs: { orderBy: { createdAt: "asc" } },
            },
          });

          if (!order) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: "Not found" })}\n\n`)
            );
            closed = true;
            controller.close();
            return;
          }

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ order })}\n\n`)
          );

          if (order.status === "COMPLETED" || order.status === "CANCELLED") {
            closed = true;
            controller.close();
          }
        } catch (err) {
          console.error("SSE tick error:", err);
        }
      };

      await sendSnapshot();
      const interval = setInterval(sendSnapshot, 1200);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(interval);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
