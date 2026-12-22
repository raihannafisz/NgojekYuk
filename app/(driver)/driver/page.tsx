"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bike,
  TrendingUp,
  MapPin,
  Navigation,
  Phone,
  MessageCircle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Star,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { MapView } from "@/components/map/map-view";
import { OrderChatSheet } from "@/components/chat/order-chat-sheet";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupiah, formatDistance } from "@/lib/utils";

interface DriverDashboardData {
  profile: {
    isOnline: boolean;
    isVerified: boolean;
    ratingAvg: number;
    totalTrips: number;
    currentLat: number;
    currentLng: number;
    user: { name: string };
    vehicle: { type: "BIKE" | "CAR"; model: string; plateNumber: string } | null;
  };
  activeOrder: {
    id: string;
    orderCode: string;
    serviceType: string;
    status: string;
    pickupAddress: string;
    pickupLat: number;
    pickupLng: number;
    dropoffAddress: string;
    dropoffLat: number;
    dropoffLng: number;
    totalFare: number;
    distanceKm: number;
    routeGeometry: string | null;
    customer: { name: string; phone: string };
  } | null;
  incomingOrder: {
    id: string;
    orderCode: string;
    serviceType: string;
    pickupAddress: string;
    dropoffAddress: string;
    totalFare: number;
    distanceKm: number;
    customer: { name: string };
  } | null;
  todayEarnings: number;
  totalEarnings: number;
  weeklyChart: { day: string; amount: number }[];
}

export default function DriverDashboardPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [countdown, setCountdown] = useState(15);
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const currentUserId = (session?.user as { id?: string })?.id;

  const { data, isLoading } = useQuery<DriverDashboardData>({
    queryKey: ["driver-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/driver");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    refetchInterval: 3000,
  });

  const incoming =
    data?.incomingOrder && data.incomingOrder.id !== dismissedId
      ? data.incomingOrder
      : null;

  // 15-second countdown for incoming order modal
  useEffect(() => {
    if (!incoming) {
      setCountdown(15);
      return;
    }
    setCountdown(15);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          setDismissedId(incoming.id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [incoming?.id]);

  const toggleOnline = async (checked: boolean) => {
    await fetch("/api/driver", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOnline: checked }),
    });
    queryClient.invalidateQueries({ queryKey: ["driver-dashboard"] });
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ["driver-dashboard"] });
  };

  const maxChart = Math.max(
    10000,
    ...(data?.weeklyChart?.map((c) => c.amount) || [10000])
  );

  return (
    <MobileShell>
      {/* Header */}
      <div className="bg-emerald-600 text-white px-5 pt-6 pb-6 rounded-b-[28px] shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-100 font-medium">Mode Mitra Driver</p>
            <h1 className="text-lg font-extrabold">
              {data?.profile?.user?.name || session?.user?.name || "Driver"}
            </h1>
            {data?.profile?.vehicle && (
              <p className="text-xs text-emerald-100 mt-0.5">
                {data.profile.vehicle.model} • {data.profile.vehicle.plateNumber}
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <Switch
              checked={data?.profile?.isOnline ?? false}
              onCheckedChange={toggleOnline}
              disabled={!data?.profile?.isVerified}
            />
            <span className="text-[11px] font-bold">
              {data?.profile?.isOnline ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
        </div>

        {data?.profile && !data.profile.isVerified && (
          <div className="mt-3 rounded-2xl bg-amber-500/20 border border-amber-300/40 p-2.5 flex items-center gap-2 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Akun sedang menunggu verifikasi Admin.</span>
          </div>
        )}
      </div>

      <div className="p-5 space-y-5">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-3xl" />
            <Skeleton className="h-48 w-full rounded-3xl" />
          </div>
        ) : data?.activeOrder ? (
          /* Active Trip View */
          <div className="space-y-4">
            <div className="h-60 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-soft">
              <MapView
                pickup={{
                  lat: data.activeOrder.pickupLat,
                  lng: data.activeOrder.pickupLng,
                }}
                dropoff={{
                  lat: data.activeOrder.dropoffLat,
                  lng: data.activeOrder.dropoffLng,
                }}
                driverPos={{
                  lat: data.profile.currentLat,
                  lng: data.profile.currentLng,
                }}
                driverType={data.profile.vehicle?.type || "BIKE"}
                routeCoords={
                  data.activeOrder.routeGeometry
                    ? JSON.parse(data.activeOrder.routeGeometry)
                    : []
                }
              />
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-soft">
              <div className="flex items-center justify-between">
                <Badge>{data.activeOrder.status}</Badge>
                <span className="text-sm font-extrabold text-emerald-600">
                  {formatRupiah(data.activeOrder.totalFare)}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                  <p className="font-semibold">{data.activeOrder.pickupAddress}</p>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-rose-500 mt-0.5 shrink-0" />
                  <p className="font-semibold">{data.activeOrder.dropoffAddress}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs font-bold">{data.activeOrder.customer.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatDistance(data.activeOrder.distanceKm)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`tel:${data.activeOrder.customer.phone}`}
                    className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Step Action Button */}
              {data.activeOrder.status === "ACCEPTED" && (
                <Button
                  className="w-full"
                  onClick={() =>
                    updateOrderStatus(data.activeOrder!.id, "PICKING_UP")
                  }
                >
                  <Navigation className="h-4 w-4" />
                  Menuju Titik Jemput
                </Button>
              )}
              {data.activeOrder.status === "PICKING_UP" && (
                <Button
                  className="w-full"
                  onClick={() =>
                    updateOrderStatus(data.activeOrder!.id, "IN_PROGRESS")
                  }
                >
                  <Bike className="h-4 w-4" />
                  Mulai Perjalanan
                </Button>
              )}
              {data.activeOrder.status === "IN_PROGRESS" && (
                <Button
                  className="w-full"
                  onClick={() =>
                    updateOrderStatus(data.activeOrder!.id, "COMPLETED")
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Selesaikan Pesanan
                </Button>
              )}
            </div>
          </div>
        ) : (
          /* Earnings & Stats View */
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-soft">
                <p className="text-[11px] font-semibold text-slate-400">
                  Pendapatan Hari Ini
                </p>
                <p className="mt-1 text-lg font-extrabold text-emerald-600">
                  {formatRupiah(data?.todayEarnings ?? 0)}
                </p>
              </div>
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-soft">
                <p className="text-[11px] font-semibold text-slate-400">
                  Rating & Trip
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-lg font-extrabold flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {data?.profile?.ratingAvg?.toFixed(1) ?? "4.9"}
                  </span>
                  <span className="text-xs text-slate-400">
                    ({data?.profile?.totalTrips ?? 0} trip)
                  </span>
                </div>
              </div>
            </div>

            {/* Weekly Earnings Bar Chart */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-extrabold">Pendapatan Mingguan</h2>
                </div>
                <span className="text-xs font-bold text-emerald-600">
                  {formatRupiah(data?.totalEarnings ?? 0)}
                </span>
              </div>

              <div className="flex items-end justify-between gap-2 h-32 pt-4">
                {(data?.weeklyChart ?? []).map((bar, i) => {
                  const pct = Math.max(8, Math.round((bar.amount / maxChart) * 100));
                  return (
                    <div
                      key={i}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pct}%` }}
                        transition={{ duration: 0.5, delay: i * 0.05 }}
                        className="w-full max-w-[28px] rounded-t-xl bg-emerald-500/90"
                      />
                      <span className="text-[10px] font-semibold text-slate-400">
                        {bar.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {data?.profile?.isOnline
                  ? "Menunggu orderan masuk di sekitarmu..."
                  : "Aktifkan status ONLINE untuk mulai menerima order."}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Incoming Order 15-Second Modal */}
      <AnimatePresence>
        {incoming && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 max-w-[480px] mx-auto"
          >
            <motion.div
              initial={{ y: 80, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 80, scale: 0.95 }}
              className="w-full rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-emerald-500/40 space-y-4"
            >
              <div className="flex items-center justify-between">
                <Badge className="bg-emerald-600 text-white">
                  ORDER MASUK • {incoming.serviceType.replace("_", " ")}
                </Badge>
                <div className="h-9 w-9 rounded-full bg-rose-100 text-rose-600 font-extrabold text-sm flex items-center justify-center">
                  {countdown}s
                </div>
              </div>

              <div>
                <p className="text-xl font-extrabold text-emerald-600">
                  {formatRupiah(incoming.totalFare)}
                </p>
                <p className="text-xs text-slate-500">
                  Customer: {incoming.customer.name} •{" "}
                  {formatDistance(incoming.distanceKm)}
                </p>
              </div>

              <div className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 text-xs">
                <p className="font-semibold truncate">
                  🟢 {incoming.pickupAddress}
                </p>
                <p className="font-semibold truncate">
                  🔴 {incoming.dropoffAddress}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDismissedId(incoming.id)}
                  className="text-rose-600 border-rose-200"
                >
                  <XCircle className="h-4 w-4" />
                  Tolak
                </Button>
                <Button
                  onClick={() => updateOrderStatus(incoming.id, "ACCEPTED")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Terima
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {data?.activeOrder && (
        <OrderChatSheet
          orderId={data.activeOrder.id}
          title={`Chat dengan ${data.activeOrder.customer.name}`}
          currentUserId={currentUserId}
          open={chatOpen}
          onClose={() => setChatOpen(false)}
        />
      )}

      <BottomNav role="DRIVER" />
    </MobileShell>
  );
}
