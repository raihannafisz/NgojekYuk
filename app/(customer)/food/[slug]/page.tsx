"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Star,
  Clock,
  Plus,
  Minus,
  ShoppingBag,
  Wallet,
  Banknote,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/store/useAppStore";
import { fetchOsrmRoute } from "@/lib/osrm";
import { formatRupiah } from "@/lib/utils";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
}

interface MerchantDetail {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  ratingAvg: number;
  prepTimeMin: number;
  menuItems: MenuItem[];
}

export default function MerchantDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: session } = useSession();

  const {
    cartMerchantId,
    cartItems,
    addToCart,
    updateCartQty,
    clearCart,
  } = useAppStore();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(
    "Grand Indonesia, Thamrin, Jakarta Pusat"
  );
  const [paymentMethod, setPaymentMethod] = useState<"WALLET" | "CASH">("WALLET");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const { data, isLoading } = useQuery<{ merchant: MerchantDetail }>({
    queryKey: ["merchant", slug],
    queryFn: async () => (await fetch(`/api/merchants/${slug}`)).json(),
  });

  const merchant = data?.merchant;
  const isSameMerchant = merchant && cartMerchantId === merchant.id;
  const activeCart = isSameMerchant ? cartItems : [];
  const itemsSubtotal = activeCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const deliveryFee = 11000;
  const totalPay = itemsSubtotal + deliveryFee;

  const handleCheckout = async () => {
    if (!session) {
      router.push("/login");
      return;
    }
    if (!merchant || activeCart.length === 0) return;

    setSubmitting(true);
    setError("");
    try {
      const dropoff = { lat: -6.1952, lng: 106.8209 };
      const route = await fetchOsrmRoute(
        { lat: merchant.lat, lng: merchant.lng },
        dropoff
      );

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: "FOOD",
          paymentMethod,
          merchantId: merchant.id,
          pickupAddress: `${merchant.name} (${merchant.address})`,
          pickupLat: merchant.lat,
          pickupLng: merchant.lng,
          dropoffAddress: deliveryAddress,
          dropoffLat: dropoff.lat,
          dropoffLng: dropoff.lng,
          distanceKm: route.distanceKm,
          durationMin: route.durationMin + merchant.prepTimeMin,
          routeGeometry: JSON.stringify(route.coordinates),
          isSimulated: true,
          items: activeCart.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
          })),
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Gagal membuat pesanan");
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/orders/${result.order.id}`);
    } catch {
      setError("Terjadi kesalahan jaringan");
      setSubmitting(false);
    }
  };

  return (
    <MobileShell withBottomNav={false} className="pb-28">
      <div className="bg-gradient-to-br from-rose-500 to-rose-600 text-white px-5 pt-5 pb-6 rounded-b-[28px]">
        <button
          onClick={() => router.back()}
          className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center mb-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        {isLoading ? (
          <Skeleton className="h-16 w-full bg-white/20" />
        ) : merchant ? (
          <div>
            <h1 className="text-xl font-extrabold">{merchant.name}</h1>
            <p className="text-xs text-rose-100 mt-1">{merchant.address}</p>
            <div className="flex items-center gap-3 mt-3 text-xs font-bold">
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                {merchant.ratingAvg.toFixed(1)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {merchant.prepTimeMin} mnt
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="p-5 space-y-3">
        <h2 className="text-sm font-extrabold">Daftar Menu</h2>
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : (
          merchant?.menuItems?.map((item) => {
            const inCart = activeCart.find((c) => c.menuItemId === item.id);
            return (
              <div
                key={item.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-4 flex items-center justify-between gap-3 shadow-soft"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                  {item.description && (
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  <p className="text-sm font-extrabold text-emerald-600 mt-1.5">
                    {formatRupiah(item.price)}
                  </p>
                </div>

                {inCart ? (
                  <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950 rounded-2xl p-1">
                    <button
                      onClick={() => updateCartQty(item.id, -1)}
                      className="h-8 w-8 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-extrabold w-5 text-center">
                      {inCart.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQty(item.id, 1)}
                      className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      addToCart(
                        {
                          id: merchant.id,
                          name: merchant.name,
                          address: merchant.address,
                          lat: merchant.lat,
                          lng: merchant.lng,
                        },
                        { menuItemId: item.id, name: item.name, price: item.price }
                      )
                    }
                  >
                    <Plus className="h-4 w-4" />
                    Tambah
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Cart Bar */}
      {activeCart.length > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 mx-auto max-w-[480px] px-5">
          <Button
            size="lg"
            onClick={() => setCheckoutOpen(true)}
            className="w-full justify-between shadow-xl"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              {activeCart.reduce((a, b) => a + b.quantity, 0)} Item
            </span>
            <span className="font-extrabold">{formatRupiah(itemsSubtotal)}</span>
          </Button>
        </div>
      )}

      {/* Checkout Sheet */}
      <BottomSheet
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        overlay
      >
        <div className="space-y-4">
          <h3 className="text-base font-extrabold">Konfirmasi Pesanan Food</h3>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500">
              Alamat Pengantaran
            </label>
            <Input
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span>Subtotal Makanan</span>
              <span className="font-bold">{formatRupiah(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Ongkos Kirim</span>
              <span className="font-bold">{formatRupiah(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-slate-200 dark:border-slate-700">
              <span>Total</span>
              <span className="text-emerald-600">{formatRupiah(totalPay)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={paymentMethod === "WALLET" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaymentMethod("WALLET")}
            >
              <Wallet className="h-4 w-4" /> YukPay
            </Button>
            <Button
              type="button"
              variant={paymentMethod === "CASH" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaymentMethod("CASH")}
            >
              <Banknote className="h-4 w-4" /> Tunai
            </Button>
          </div>

          {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

          <Button
            size="lg"
            className="w-full"
            disabled={submitting}
            onClick={handleCheckout}
          >
            {submitting ? "Memproses..." : "Pesan & Antar Sekarang"}
          </Button>
        </div>
      </BottomSheet>
    </MobileShell>
  );
}
