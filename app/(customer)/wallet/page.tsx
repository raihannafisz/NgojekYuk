"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet, Plus, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRupiah } from "@/lib/utils";

interface WalletTx {
  id: string;
  type: string;
  amount: number;
  description: string;
  createdAt: string;
}

export default function WalletPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = session?.user as { role?: string } | undefined;

  const [topupOpen, setTopupOpen] = useState(false);
  const [amount, setAmount] = useState(50000);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery<{
    balance: number;
    transactions: WalletTx[];
  }>({
    queryKey: ["wallet"],
    queryFn: async () => (await fetch("/api/wallet")).json(),
    enabled: Boolean(session),
  });

  const handleTopup = async () => {
    setSubmitting(true);
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, method: "Simulasi VA" }),
    });
    setSubmitting(false);
    if (res.ok) {
      setTopupOpen(false);
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      queryClient.invalidateQueries({ queryKey: ["home-data"] });
    }
  };

  if (!session) {
    return (
      <MobileShell>
        <EmptyState
          title="Masuk ke YukPay"
          description="Silakan login untuk melihat saldo dan riwayat transaksi."
          actionLabel="Masuk Sekarang"
          onAction={() => router.push("/login")}
        />
        <BottomNav />
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <div className="p-5 space-y-6">
        <h1 className="text-xl font-extrabold">YukPay Wallet</h1>

        {/* Balance Card */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-100 uppercase tracking-wider">
              Saldo Tersedia
            </span>
            <Wallet className="h-5 w-5 text-emerald-100" />
          </div>
          {isLoading ? (
            <Skeleton className="h-9 w-40 mt-2 bg-white/20" />
          ) : (
            <p className="mt-2 text-3xl font-extrabold">
              {formatRupiah(data?.balance ?? 0)}
            </p>
          )}
          <Button
            onClick={() => setTopupOpen(true)}
            variant="secondary"
            size="sm"
            className="mt-5 rounded-xl font-bold"
          >
            <Plus className="h-4 w-4" />
            Top Up Saldo
          </Button>
        </div>

        {/* Transaction History */}
        <div>
          <h2 className="text-sm font-extrabold mb-3">Riwayat Transaksi</h2>
          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          ) : !data?.transactions || data.transactions.length === 0 ? (
            <EmptyState
              title="Belum ada transaksi"
              description="Transaksi top up dan pembayaranmu akan tercatat di sini."
            />
          ) : (
            <div className="space-y-2.5">
              {data.transactions.map((tx) => {
                const isPlus = tx.amount > 0;
                return (
                  <div
                    key={tx.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3.5 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isPlus
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950"
                            : "bg-rose-50 text-rose-600 dark:bg-rose-950"
                        }`}
                      >
                        {isPlus ? (
                          <ArrowDownLeft className="h-5 w-5" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {new Date(tx.createdAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-extrabold shrink-0 ml-2 ${
                        isPlus ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {isPlus ? "+" : ""}
                      {formatRupiah(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Up Bottom Sheet */}
      <BottomSheet
        open={topupOpen}
        onClose={() => setTopupOpen(false)}
        overlay
      >
        <div className="space-y-4">
          <h3 className="text-base font-extrabold">Top Up YukPay (Simulasi)</h3>
          <div className="grid grid-cols-3 gap-2">
            {[20000, 50000, 100000, 200000, 500000, 1000000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(val)}
                className={`py-2.5 rounded-2xl text-xs font-bold border ${
                  amount === val
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                {formatRupiah(val)}
              </button>
            ))}
          </div>
          <Input
            type="number"
            min={10000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
          <Button
            size="lg"
            className="w-full"
            disabled={submitting}
            onClick={handleTopup}
          >
            {submitting ? "Memproses..." : `Konfirmasi Top Up ${formatRupiah(amount)}`}
          </Button>
        </div>
      </BottomSheet>

      <BottomNav role={user?.role} />
    </MobileShell>
  );
}
