"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRupiah } from "@/lib/utils";

export default function DriverHistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["driver-dashboard"],
    queryFn: async () => (await fetch("/api/driver")).json(),
  });

  const trips = data?.recentTrips || [];

  return (
    <MobileShell>
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-xl font-extrabold">Riwayat Trip Driver</h1>
        <p className="text-xs text-slate-500">Daftar perjalanan yang telah diselesaikan</p>
      </div>

      <div className="px-5 space-y-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)
        ) : trips.length === 0 ? (
          <EmptyState
            title="Belum ada trip selesai"
            description="Trip yang sudah kamu selesaikan akan muncul di sini."
          />
        ) : (
          trips.map((t: { id: string; orderCode: string; dropoffAddress: string; totalFare: number; serviceType: string }) => (
            <div
              key={t.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{t.dropoffAddress}</p>
                  <p className="text-[11px] text-slate-400">
                    {t.orderCode} • {t.serviceType}
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-emerald-600 ml-2 shrink-0">
                +{formatRupiah(Math.round(t.totalFare * 0.85))}
              </span>
            </div>
          ))
        )}
      </div>

      <BottomNav role="DRIVER" />
    </MobileShell>
  );
}
