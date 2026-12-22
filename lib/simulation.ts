import { prisma } from "@/lib/prisma";
import { OrderStatus, ServiceType, WalletTxType } from "@prisma/client";

/**
 * Advances a simulated order based on elapsed time since creation.
 * Timeline (in seconds):
 * 0 - 4s   : SEARCHING (radar pulse)
 * 4 - 8s   : ACCEPTED (driver assigned)
 * 8 - 16s  : PICKING_UP (driver moves toward pickup)
 * 16 - 34s : IN_PROGRESS (driver moves along OSRM route from pickup to dropoff)
 * >= 34s   : COMPLETED
 */
export async function tickSimulatedOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      driver: {
        include: { driverProfile: true },
      },
    },
  });

  if (!order || !order.isSimulated) return order;
  if (order.status === "COMPLETED" || order.status === "CANCELLED") return order;

  const elapsedSec = (Date.now() - order.createdAt.getTime()) / 1000;

  let coords: [number, number][] = [
    [order.pickupLat, order.pickupLng],
    [order.dropoffLat, order.dropoffLng],
  ];

  if (order.routeGeometry) {
    try {
      const parsed = JSON.parse(order.routeGeometry);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        coords = parsed;
      }
    } catch {
      // keep fallback
    }
  }

  // Assign a dummy online driver if still unassigned and elapsed >= 3.5s
  if (!order.driverId && elapsedSec >= 3.5) {
    const vehicleType = order.serviceType === ServiceType.RIDE_CAR ? "CAR" : "BIKE";
    const candidate = await prisma.user.findFirst({
      where: {
        role: "DRIVER",
        isActive: true,
        driverProfile: {
          isVerified: true,
          vehicle: { type: vehicleType },
        },
      },
      include: { driverProfile: true },
    });

    if (candidate) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          driverId: candidate.id,
          status: OrderStatus.ACCEPTED,
          statusLogs: {
            create: {
              status: OrderStatus.ACCEPTED,
              note: `Driver ${candidate.name} menerima pesanan`,
            },
          },
        },
      });
      return prisma.order.findUnique({ where: { id: order.id } });
    }
  }

  // Determine target status & interpolated driver coordinates
  if (order.driverId && order.driver?.driverProfile) {
    const startLat = order.pickupLat + 0.004;
    const startLng = order.pickupLng + 0.004;

    if (elapsedSec >= 34) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.COMPLETED,
            statusLogs: {
              create: {
                status: OrderStatus.COMPLETED,
                note: "Pesanan selesai! Terima kasih telah menggunakan NGOJEKYUK",
              },
            },
          },
        });

        await tx.driverProfile.update({
          where: { userId: order.driverId! },
          data: {
            currentLat: order.dropoffLat,
            currentLng: order.dropoffLng,
            totalTrips: { increment: 1 },
          },
        });

        // Credit driver wallet
        const driverWallet = await tx.wallet.findUnique({
          where: { userId: order.driverId! },
        });
        if (driverWallet) {
          const earning = Math.round(order.totalFare * 0.85);
          await tx.wallet.update({
            where: { id: driverWallet.id },
            data: { balance: { increment: earning } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: driverWallet.id,
              type: WalletTxType.EARNING,
              amount: earning,
              description: `Pendapatan order ${order.orderCode}`,
              referenceId: order.id,
            },
          });
        }
      });
    } else if (elapsedSec >= 16) {
      // IN_PROGRESS: interpolate along OSRM route
      const progress = Math.min(1, (elapsedSec - 16) / 18);
      const idxFloat = progress * (coords.length - 1);
      const idx = Math.floor(idxFloat);
      const frac = idxFloat - idx;
      const p1 = coords[idx] || coords[0];
      const p2 = coords[Math.min(idx + 1, coords.length - 1)] || p1;
      const lat = p1[0] + (p2[0] - p1[0]) * frac;
      const lng = p1[1] + (p2[1] - p1[1]) * frac;

      if (order.status !== OrderStatus.IN_PROGRESS) {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.IN_PROGRESS,
            statusLogs: {
              create: {
                status: OrderStatus.IN_PROGRESS,
                note: "Dalam perjalanan menuju lokasi tujuan",
              },
            },
          },
        });
      }

      await prisma.driverProfile.update({
        where: { userId: order.driverId },
        data: { currentLat: lat, currentLng: lng },
      });
    } else if (elapsedSec >= 8) {
      // PICKING_UP: interpolate from nearby start to pickup
      const progress = Math.min(1, (elapsedSec - 8) / 8);
      const lat = startLat + (order.pickupLat - startLat) * progress;
      const lng = startLng + (order.pickupLng - startLng) * progress;

      if (order.status !== OrderStatus.PICKING_UP) {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.PICKING_UP,
            statusLogs: {
              create: {
                status: OrderStatus.PICKING_UP,
                note: "Driver sedang menuju titik penjemputan",
              },
            },
          },
        });
      }

      await prisma.driverProfile.update({
        where: { userId: order.driverId },
        data: { currentLat: lat, currentLng: lng },
      });
    }
  }

  return prisma.order.findUnique({ where: { id: order.id } });
}
