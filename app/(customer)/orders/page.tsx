"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bike, Car, UtensilsCrossed, Package, ChevronRight } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRupiah } from "@/lib/utils";

interface OrderSummary {
  id: string;
  orderCode: string;
  serviceType: string;
  status: string;
  dropoffAddress: string;
  totalFare: number;
  createdAt: string;
}

const TABS = ["SEMUA", "AKTIF", "SELESAI"] as const;

export default function OrdersHistoryPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("SEMUA");
  const user = session?.user as { role?: string } | undefined;

  const { data, isLoading } = useQuery<{ orders: OrderSummary[] }>({
    queryKey: ["my-orders"],
    queryFn: async () => (await fetch("/api/orders")).json(),
    enabled: Boolean(session),
  });

  if (!session) {
    return (
      <MobileShell>
        <EmptyState
          title="Belum Masuk"
          description="Login untuk melihat riwayat dan status pesananmu."
          actionLabel="Masuk"
          onAction={() => router.push("/login")}
        />
        <BottomNav />
      </MobileShell>
    );
  }

  const filtered = (data?.orders || []).filter((o) => {
    if (tab === "AKTIF")
      return ["SEARCHING", "ACCEPTED", "PICKING_UP", "IN_PROGRESS"].includes(o.status);
    if (tab === "SELESAI") return o.status === "COMPLETED";
    return true;
  });

  const getIcon = (type: string) => {
    if (type === "RIDE_CAR") return Car;
    if (type === "FOOD") return UtensilsCrossed;
    if (type === "SEND") return Package;
    return Bike;
  };

  return (
    <MobileShell>
      <div className="p-5 space-y-4">
        <h1 className="text-xl font-extrabold">Aktivitas & Riwayat</h1>

        <div className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                tab === t
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-3xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Belum ada pesanan"
            description="Pesanan Ride, Food, atau Send kamu akan tampil di sini."
            actionLabel="Pesan Sekarang"
            onAction={() => router.push("/")}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => {
              const Icon = getIcon(ord.serviceType);
              return (
                <Link
                  key={ord.id}
                  href={`/orders/${ord.id}`}
                  className="block rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-4 shadow-soft active:scale-[0.98] transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold">{ord.orderCode}</span>
                    </div>
                    <Badge
                      variant={
                        ord.status === "COMPLETED"
                          ? "default"
                          : ord.status === "CANCELLED"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {ord.status}
                    </Badge>
                  </div>

                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {ord.dropoffAddress}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {new Date(ord.createdAt).toLocaleDateString("id-ID")}
                    </span>
                    <span className="font-extrabold text-emerald-600 flex items-center">
                      {formatRupiah(ord.totalFare)}
                      <ChevronRight className="h-4 w-4 ml-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav role={user?.role} />
    </MobileShell>
  );
}
