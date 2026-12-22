"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Bike,
  Car,
  UtensilsCrossed,
  Package,
  Wallet,
  Plus,
  ChevronRight,
  MapPin,
  Sparkles,
  Moon,
  Sun,
  Star,
  Clock,
  Navigation,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";
import { formatRupiah } from "@/lib/utils";

interface HomeData {
  walletBalance: number;
  promos: {
    id: string;
    code: string;
    title: string;
    description: string;
  }[];
  merchants: {
    id: string;
    name: string;
    slug: string;
    category: string;
    ratingAvg: number;
    prepTimeMin: number;
  }[];
  recentOrders: {
    id: string;
    orderCode: string;
    serviceType: string;
    status: string;
    dropoffAddress: string;
    totalFare: number;
    createdAt: string;
  }[];
  activeOrder: {
    id: string;
    orderCode: string;
    serviceType: string;
    status: string;
    dropoffAddress: string;
  } | null;
}

const SERVICES = [
  {
    id: "RIDE_BIKE",
    label: "RideBike",
    desc: "Cepat & hemat",
    href: "/ride?type=RIDE_BIKE",
    icon: Bike,
    color: "bg-emerald-500",
    light: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "RIDE_CAR",
    label: "RideCar",
    desc: "Nyaman ber-AC",
    href: "/ride?type=RIDE_CAR",
    icon: Car,
    color: "bg-teal-600",
    light: "bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400",
  },
  {
    id: "FOOD",
    label: "Food",
    desc: "Kuliner favorit",
    href: "/food",
    icon: UtensilsCrossed,
    color: "bg-rose-500",
    light: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
  },
  {
    id: "SEND",
    label: "Send",
    desc: "Kirim paket",
    href: "/send",
    icon: Package,
    color: "bg-amber-500",
    light: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
  },
];

export default function CustomerHomePage() {
  const { data: session } = useSession();
  const { darkMode, toggleDarkMode } = useAppStore();
  const user = session?.user as { name?: string; role?: string } | undefined;

  const { data, isLoading } = useQuery<HomeData>({
    queryKey: ["home-data"],
    queryFn: async () => {
      const res = await fetch("/api/home");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const firstName = user?.name?.split(" ")[0] || "Sobat";

  return (
    <MobileShell>
      {/* Top Emerald Header */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 text-white px-5 pt-6 pb-14 rounded-b-[32px] shadow-lg shadow-emerald-900/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-100 text-xs font-medium">
              <MapPin className="h-3.5 w-3.5" />
              <span>Jakarta Pusat, Indonesia</span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight">
              Halo, {firstName}! 👋
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle Dark Mode"
              className="h-10 w-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center active:scale-95 transition"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {!session && (
              <Link href="/login">
                <Button size="sm" variant="secondary" className="rounded-2xl font-bold">
                  Masuk
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Search shortcut */}
        <Link
          href="/ride"
          className="mt-4 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 text-slate-500 dark:text-slate-400 px-4 py-3 shadow-md active:scale-[0.98] transition"
        >
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
          <span className="text-sm font-medium">Mau pergi ke mana hari ini?</span>
        </Link>
      </div>

      {/* Floating Wallet Card */}
      <div className="px-5 -mt-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-4 shadow-soft flex items-center justify-between"
        >
          <Link href="/wallet" className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Saldo YukPay
              </p>
              {isLoading ? (
                <Skeleton className="h-5 w-24 mt-1" />
              ) : (
                <p className="text-base font-extrabold text-slate-900 dark:text-white">
                  {session ? formatRupiah(data?.walletBalance ?? 0) : "Rp 0"}
                </p>
              )}
            </div>
          </Link>

          <Link href="/wallet">
            <Button size="sm" className="rounded-xl gap-1">
              <Plus className="h-4 w-4" />
              Top Up
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Active Order Banner */}
      {data?.activeOrder && (
        <div className="px-5 mt-4">
          <Link href={`/orders/${data.activeOrder.id}`}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl bg-emerald-600 text-white p-4 shadow-md flex items-center justify-between active:scale-[0.98] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
                  <Navigation className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-100">
                    Pesanan Aktif • {data.activeOrder.status}
                  </p>
                  <p className="text-sm font-bold truncate">
                    {data.activeOrder.dropoffAddress}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0" />
            </motion.div>
          </Link>
        </div>
      )}

      {/* Services Grid */}
      <section className="px-5 mt-6">
        <div className="grid grid-cols-4 gap-3">
          {SERVICES.map((srv, i) => {
            const Icon = srv.icon;
            return (
              <motion.div
                key={srv.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileTap={{ scale: 0.92 }}
              >
                <Link
                  href={srv.href}
                  className="flex flex-col items-center text-center group"
                >
                  <div
                    className={`h-14 w-14 rounded-2xl ${srv.light} flex items-center justify-center shadow-sm border border-black/5 dark:border-white/5 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {srv.label}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Promo Carousel */}
      <section className="mt-7">
        <div className="px-5 flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Promo Spesial Buatmu
            </h2>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar px-5 snap-x">
          {isLoading
            ? [1, 2].map((i) => (
                <Skeleton key={i} className="h-28 w-64 shrink-0 rounded-3xl" />
              ))
            : (data?.promos ?? []).map((promo, idx) => (
                <motion.div
                  key={promo.id}
                  whileTap={{ scale: 0.97 }}
                  className={`snap-start shrink-0 w-64 rounded-3xl p-4 text-white shadow-md ${
                    idx % 2 === 0
                      ? "bg-gradient-to-br from-emerald-600 to-teal-700"
                      : "bg-gradient-to-br from-slate-800 to-slate-900 dark:from-emerald-900 dark:to-slate-900"
                  }`}
                >
                  <Badge className="bg-white/20 text-white border-0 mb-2">
                    {promo.code}
                  </Badge>
                  <h3 className="font-bold text-sm line-clamp-1">{promo.title}</h3>
                  <p className="text-[11px] text-white/80 mt-1 line-clamp-2">
                    {promo.description}
                  </p>
                </motion.div>
              ))}
        </div>
      </section>
      
      {/* Popular Food Merchants */}
      <section className="px-5 mt-7">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Kuliner Terlaris
          </h2>
          <Link
            href="/food"
            className="text-xs font-bold text-emerald-600 flex items-center"
          >
            Lihat Semua <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {isLoading
            ? [1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)
            : (data?.merchants ?? []).slice(0, 4).map((m) => (
                <Link
                  key={m.id}
                  href={`/food/${m.slug}`}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3.5 shadow-soft active:scale-[0.97] transition"
                >
                  <div className="h-10 w-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center mb-2.5">
                    <UtensilsCrossed className="h-5 w-5" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                    {m.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{m.category}</p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-0.5 text-amber-500">
                      <Star className="h-3 w-3 fill-amber-500" />
                      {m.ratingAvg.toFixed(1)}
                    </span>
                    <span>•</span>
                    <span>{m.prepTimeMin} mnt</span>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* Recent Orders */}
      <section className="px-5 mt-7 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Aktivitas Terakhir
          </h2>
          <Link
            href="/orders"
            className="text-xs font-bold text-emerald-600 flex items-center"
          >
            Semua <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
        ) : data?.recentOrders && data.recentOrders.length > 0 ? (
          <div className="space-y-2.5">
            {data.recentOrders.slice(0, 3).map((ord) => (
              <Link
                key={ord.id}
                href={`/orders/${ord.id}`}
                className="flex items-center justify-between rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3.5 active:scale-[0.98] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {ord.dropoffAddress}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {ord.serviceType.replace("_", " ")} • {ord.status}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-600 shrink-0 ml-2">
                  {formatRupiah(ord.totalFare)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500">
            Belum ada riwayat perjalanan. Yuk mulai pesan!
          </div>
        )}
      </section>

      <BottomNav role={user?.role} />
    </MobileShell>
  );
}
