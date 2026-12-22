"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Package, MapPin, Wallet, Banknote } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { MapView } from "@/components/map/map-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchOsrmRoute } from "@/lib/osrm";
import { formatRupiah, formatDistance } from "@/lib/utils";

export default function SendPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [pickupAddress, setPickupAddress] = useState("Stasiun Gambir, Jakarta Pusat");
  const [dropoffAddress, setDropoffAddress] = useState("SCBD Sudirman, Jakarta Selatan");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [weightKg, setWeightKg] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState<"WALLET" | "CASH">("WALLET");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const pickup = { lat: -6.1767, lng: 106.8306 };
  const dropoff = { lat: -6.2241, lng: 106.8098 };
  const estDistanceKm = 6.2;
  const estFare = 8000 + Math.round(estDistanceKm * 3000);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push("/login");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const route = await fetchOsrmRoute(pickup, dropoff);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: "SEND",
          paymentMethod,
          pickupAddress,
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          dropoffAddress,
          dropoffLat: dropoff.lat,
          dropoffLng: dropoff.lng,
          distanceKm: route.distanceKm,
          durationMin: route.durationMin,
          routeGeometry: JSON.stringify(route.coordinates),
          packageDetails: JSON.stringify({
            recipientName,
            recipientPhone,
            itemDesc,
            weightKg,
          }),
          isSimulated: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat pesanan Send");
        setSubmitting(false);
        return;
      }
      router.push(`/orders/${data.order.id}`);
    } catch {
      setError("Terjadi kesalahan jaringan");
      setSubmitting(false);
    }
  };

  return (
    <MobileShell withBottomNav={false}>
      <div className="bg-amber-500 text-white px-5 pt-5 pb-5 rounded-b-[28px] flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold">NgojekYuk Send</h1>
          <p className="text-xs text-amber-50">Kirim barang cepat & aman</p>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="h-44 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800">
          <MapView pickup={pickup} dropoff={dropoff} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Lokasi Penjemputan
            </label>
            <Input
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Lokasi Tujuan
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-rose-500" />
              <Input
                className="pl-10"
                value={dropoffAddress}
                onChange={(e) => setDropoffAddress(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Input
              placeholder="Nama Penerima"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              required
            />
            <Input
              placeholder="No. HP Penerima"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <Textarea
                placeholder="Detail barang (misal: Dokumen, Baju)"
                className="min-h-[44px] py-2.5"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                required
              />
            </div>
            <Input
              type="number"
              min={1}
              max={20}
              placeholder="Berat (kg)"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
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

          <Button type="submit" size="lg" className="w-full justify-between" disabled={submitting}>
            <span className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              {submitting ? "Memproses..." : `Kirim (${formatDistance(estDistanceKm)})`}
            </span>
            <span className="font-extrabold">{formatRupiah(estFare)}</span>
          </Button>
        </form>
      </div>
    </MobileShell>
  );
}
