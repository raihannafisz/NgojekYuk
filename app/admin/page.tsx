"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Shield,
  Users,
  Bike,
  Tag,
  Activity,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRupiah } from "@/lib/utils";

type AdminTab = "OVERVIEW" | "DRIVERS" | "MERCHANTS" | "TARIFFS" | "PROMOS" | "USERS";

interface AdminData {
  stats: {
    totalOrders: number;
    totalRevenue: number;
    activeDriversCount: number;
    liveOrdersCount: number;
  };
  liveOrders: {
    id: string;
    orderCode: string;
    serviceType: string;
    status: string;
    totalFare: number;
    customer: { name: string };
    driver: { name: string } | null;
  }[];
  drivers: {
    id: string;
    isVerified: boolean;
    isOnline: boolean;
    user: { id: string; name: string; email: string };
    vehicle: { type: string; model: string; plateNumber: string } | null;
  }[];
  users: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
  }[];
  merchants: {
    id: string;
    name: string;
    category: string;
    address: string;
    isOpen: boolean;
  }[];
  tariffs: {
    id: string;
    serviceType: string;
    baseFare: number;
    perKmFare: number;
    surgeMultiplier: number;
  }[];
  promos: {
    id: string;
    code: string;
    title: string;
    discountValue: number;
    discountType: string;
    isActive: boolean;
  }[];
}

export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = session?.user as { role?: string } | undefined;

  const [tab, setTab] = useState<AdminTab>("OVERVIEW");
  const [newPromo, setNewPromo] = useState({ code: "", title: "", discountValue: 10000 });

  const { data, isLoading, error } = useQuery<AdminData>({
    queryKey: ["admin-data"],
    queryFn: async () => {
      const res = await fetch("/api/admin");
      if (!res.ok) throw new Error("Forbidden");
      return res.json();
    },
    refetchInterval: 5000,
    enabled: user?.role === "ADMIN",
  });

  if (session && user?.role !== "ADMIN") {
    return (
      <MobileShell>
        <EmptyState
          variant="error"
          title="Akses Ditolak"
          description="Halaman ini hanya untuk Admin NGOJEKYUK."
          actionLabel="Kembali ke Home"
          onAction={() => router.push("/")}
        />
        <BottomNav role={user?.role} />
      </MobileShell>
    );
  }

  const patchAdmin = async (payload: Record<string, unknown>) => {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
  };

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPromo),
    });
    setNewPromo({ code: "", title: "", discountValue: 10000 });
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
  };

  return (
    <MobileShell>
      <div className="bg-slate-900 text-white px-5 pt-6 pb-5 rounded-b-[28px]">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
          <Shield className="h-4 w-4" />
          <span>ADMIN PANEL</span>
        </div>
        <h1 className="text-xl font-extrabold mt-1">Kontrol NGOJEKYUK</h1>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-4">
          {(["OVERVIEW", "DRIVERS", "MERCHANTS", "TARIFFS", "PROMOS", "USERS"] as AdminTab[]).map(
            (t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  tab === t
                    ? "bg-emerald-600 text-white"
                    : "bg-white/10 text-slate-300"
                }`}
              >
                {t}
              </button>
            )
          )}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-3xl" />
            <Skeleton className="h-40 w-full rounded-3xl" />
          </div>
        ) : error ? (
          <EmptyState
            variant="error"
            title="Gagal memuat data"
            description="Pastikan kamu login sebagai Admin."
            actionLabel="Login Admin"
            onAction={() => router.push("/login")}
          />
        ) : (
          <>
            {tab === "OVERVIEW" && data && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] text-slate-400 font-semibold">
                      Total Pendapatan
                    </p>
                    <p className="text-base font-extrabold text-emerald-600 mt-1">
                      {formatRupiah(data.stats.totalRevenue)}
                    </p>
                  </div>
                  <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] text-slate-400 font-semibold">
                      Total Order
                    </p>
                    <p className="text-base font-extrabold mt-1">
                      {data.stats.totalOrders}
                    </p>
                  </div>
                  <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] text-slate-400 font-semibold">
                      Driver Aktif
                    </p>
                    <p className="text-base font-extrabold text-emerald-600 mt-1">
                      {data.stats.activeDriversCount}
                    </p>
                  </div>
                  <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] text-slate-400 font-semibold">
                      Order Live
                    </p>
                    <p className="text-base font-extrabold text-amber-500 mt-1">
                      {data.stats.liveOrdersCount}
                    </p>
                  </div>
                </div>

                <div>
                  <h2 className="text-sm font-extrabold mb-2.5 flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    Monitoring Order Live
                  </h2>
                  {data.liveOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-400">
                      Tidak ada order aktif saat ini.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {data.liveOrders.map((o) => (
                        <div
                          key={o.id}
                          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold">
                              {o.orderCode} • {o.customer.name}
                            </p>
                            <p className="text-slate-400">
                              Driver: {o.driver?.name || "Mencari..."}
                            </p>
                          </div>
                          <Badge>{o.status}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "DRIVERS" && data && (
              <div className="space-y-2.5">
                {data.drivers.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Bike className="h-4 w-4 text-emerald-600" />
                        <p className="text-xs font-bold">{d.user.name}</p>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {d.vehicle?.model} ({d.vehicle?.plateNumber})
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={d.isVerified ? "secondary" : "default"}
                      onClick={() =>
                        patchAdmin({
                          action: "VERIFY_DRIVER",
                          driverProfileId: d.id,
                          isVerified: !d.isVerified,
                        })
                      }
                    >
                      {d.isVerified ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" /> Verifikasi
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {tab === "MERCHANTS" && data && (
              <div className="space-y-2.5">
                {data.merchants.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-xs font-bold truncate">{m.name}</p>
                      <p className="text-[11px] text-emerald-600 font-semibold">
                        {m.category}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {m.address}
                      </p>
                    </div>
                    <Switch
                      checked={m.isOpen}
                      onCheckedChange={(val) =>
                        patchAdmin({
                          action: "TOGGLE_MERCHANT",
                          merchantId: m.id,
                          isOpen: val,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === "TARIFFS" && data && (
              <div className="space-y-3">
                {data.tariffs.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2"
                  >
                    <p className="text-xs font-extrabold text-emerald-600">
                      {t.serviceType}
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400">Base</span>
                        <p className="font-bold">{formatRupiah(t.baseFare)}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400">Per Km</span>
                        <p className="font-bold">{formatRupiah(t.perKmFare)}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400">Surge</span>
                        <p className="font-bold">{t.surgeMultiplier}x</p>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          patchAdmin({
                            action: "UPDATE_TARIFF",
                            serviceType: t.serviceType,
                            baseFare: t.baseFare + 1000,
                            perKmFare: t.perKmFare,
                            surgeMultiplier: t.surgeMultiplier,
                          })
                        }
                      >
                        +Rp1.000 Base
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          patchAdmin({
                            action: "UPDATE_TARIFF",
                            serviceType: t.serviceType,
                            baseFare: t.baseFare,
                            perKmFare: t.perKmFare,
                            surgeMultiplier: t.surgeMultiplier === 1 ? 1.2 : 1.0,
                          })
                        }
                      >
                        Toggle Surge ({t.surgeMultiplier === 1 ? "1.2x" : "1.0x"})
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "PROMOS" && data && (
              <div className="space-y-4">
                <form
                  onSubmit={createPromo}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
                >
                  <p className="text-xs font-extrabold flex items-center gap-1.5">
                    <Tag className="h-4 w-4 text-emerald-600" />
                    Buat Promo Baru
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Kode (cth: GAJIAN)"
                      value={newPromo.code}
                      onChange={(e) =>
                        setNewPromo({ ...newPromo, code: e.target.value })
                      }
                      className="h-9 text-xs uppercase"
                      required
                    />
                    <Input
                      type="number"
                      placeholder="Potongan Rp"
                      value={newPromo.discountValue}
                      onChange={(e) =>
                        setNewPromo({
                          ...newPromo,
                          discountValue: Number(e.target.value),
                        })
                      }
                      className="h-9 text-xs"
                      required
                    />
                  </div>
                  <Input
                    placeholder="Judul Promo"
                    value={newPromo.title}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, title: e.target.value })
                    }
                    className="h-9 text-xs"
                    required
                  />
                  <Button type="submit" size="sm" className="w-full">
                    Simpan Promo
                  </Button>
                </form>

                <div className="space-y-2">
                  {data.promos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center justify-between"
                    >
                      <div>
                        <Badge>{p.code}</Badge>
                        <p className="text-xs font-bold mt-1">{p.title}</p>
                      </div>
                      <Switch
                        checked={p.isActive}
                        onCheckedChange={(val) =>
                          patchAdmin({
                            action: "TOGGLE_PROMO",
                            promoId: p.id,
                            isActive: val,
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "USERS" && data && (
              <div className="space-y-2">
                {data.users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        <p className="text-xs font-bold">{u.name}</p>
                        <Badge variant="secondary">{u.role}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </div>
                    <Switch
                      checked={u.isActive}
                      onCheckedChange={(val) =>
                        patchAdmin({
                          action: "TOGGLE_USER",
                          userId: u.id,
                          isActive: val,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <BottomNav role="ADMIN" />
    </MobileShell>
  );
}
