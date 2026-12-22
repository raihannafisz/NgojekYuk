"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Search,
  Star,
  Clock,
  UtensilsCrossed,
  ShoppingBag,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppStore } from "@/store/useAppStore";

const CATEGORIES = [
  "Semua",
  "Indonesian",
  "Mie & Bakso",
  "Kopi & Minuman",
  "Ayam & Bebek",
  "Martabak & Dessert",
];

interface MerchantItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  address: string;
  ratingAvg: number;
  prepTimeMin: number;
  isOpen: boolean;
}

export default function FoodListPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const cartItems = useAppStore((s) => s.cartItems);

  const { data, isLoading } = useQuery<{ merchants: MerchantItem[] }>({
    queryKey: ["merchants", search, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (category !== "Semua") params.set("category", category);
      return (await fetch(`/api/merchants?${params.toString()}`)).json();
    },
  });

  const totalQty = cartItems.reduce((a, b) => a + b.quantity, 0);

  return (
    <MobileShell withBottomNav={false}>
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold">NgojekYuk Food</h1>
              <p className="text-xs text-slate-400">Pesan makanan favoritmu</p>
            </div>
          </div>
          {totalQty > 0 && (
            <div className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
              <ShoppingBag className="h-4 w-4" />
              {totalQty}
            </div>
          )}
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Cari resto atau makanan..."
            className="pl-10 h-10 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                category === cat
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full rounded-3xl" />)
        ) : !data?.merchants || data.merchants.length === 0 ? (
          <EmptyState
            title="Resto tidak ditemukan"
            description="Coba kata kunci atau kategori lain."
          />
        ) : (
          data.merchants.map((m) => (
            <Link
              key={m.id}
              href={`/food/${m.slug}`}
              className="flex gap-3.5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-4 shadow-soft active:scale-[0.98] transition"
            >
              <div className="h-20 w-20 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center shrink-0">
                <UtensilsCrossed className="h-8 w-8" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {m.name}
                </h2>
                <p className="text-[11px] font-semibold text-emerald-600">
                  {m.category}
                </p>
                <p className="text-xs text-slate-500 line-clamp-1 mt-1">
                  {m.description}
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1 text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-500" />
                    {m.ratingAvg.toFixed(1)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {m.prepTimeMin} mnt
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </MobileShell>
  );
}
