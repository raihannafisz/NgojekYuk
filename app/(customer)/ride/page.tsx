"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Navigation,
  Bike,
  Car,
  Wallet,
  Banknote,
  Tag,
  Crosshair,
  Clock,
  Route,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { MapView } from "@/components/map/map-view";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  fetchOsrmRoute,
  searchAddressNominatim,
  reverseGeocodeNominatim,
  NominatimPlace,
  LatLng,
} from "@/lib/osrm";
import { formatRupiah, formatDistance } from "@/lib/utils";

const QUICK_PLACES = [
  { label: "Monas, Jakarta Pusat", lat: -6.1754, lng: 106.8272 },
  { label: "Grand Indonesia, Thamrin", lat: -6.1952, lng: 106.8209 },
  { label: "Stasiun Gambir", lat: -6.1767, lng: 106.8306 },
  { label: "SCBD Sudirman", lat: -6.2241, lng: 106.8098 },
];

interface Tariff {
  serviceType: string;
  baseFare: number;
  perKmFare: number;
  minFare: number;
  surgeMultiplier: number;
}

function RideBookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const initialType =
    searchParams.get("type") === "RIDE_CAR" ? "RIDE_CAR" : "RIDE_BIKE";

  const [serviceType, setServiceType] = useState<"RIDE_BIKE" | "RIDE_CAR">(
    initialType
  );
  const [pickup, setPickup] = useState<(LatLng & { address: string }) | null>({
    lat: -6.1754,
    lng: 106.8272,
    address: "Monas, Jakarta Pusat",
  });
  const [dropoff, setDropoff] = useState<(LatLng & { address: string }) | null>(
    null
  );

  const [activeField, setActiveField] = useState<"pickup" | "dropoff" | null>(
    "dropoff"
  );
  const [pinMode, setPinMode] = useState<"pickup" | "dropoff" | null>(null);
  const [queryText, setQueryText] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimPlace[]>([]);

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [durationMin, setDurationMin] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState<"WALLET" | "CASH">("WALLET");
  const [promoCode, setPromoCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoMsg, setPromoMsg] = useState("");
  const [isSimulated, setIsSimulated] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const { data: homeData } = useQuery<{
    tariffs: Tariff[];
    walletBalance: number;
  }>({
    queryKey: ["home-data"],
    queryFn: async () => (await fetch("/api/home")).json(),
  });

  // Search Nominatim debounced
  useEffect(() => {
    if (!queryText || queryText.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await searchAddressNominatim(queryText);
      setSuggestions(results);
    }, 450);
    return () => clearTimeout(timer);
  }, [queryText]);

  // Calculate OSRM route when pickup & dropoff both exist
  useEffect(() => {
    if (!pickup || !dropoff) return;
    let active = true;
    (async () => {
      const route = await fetchOsrmRoute(pickup, dropoff);
      if (!active) return;
      setRouteCoords(route.coordinates);
      setDistanceKm(route.distanceKm);
      setDurationMin(route.durationMin);
    })();
    return () => {
      active = false;
    };
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng]);

  const calcFare = (type: "RIDE_BIKE" | "RIDE_CAR") => {
    const t = homeData?.tariffs?.find((x) => x.serviceType === type);
    const base = t?.baseFare ?? (type === "RIDE_CAR" ? 12000 : 6000);
    const perKm = t?.perKmFare ?? (type === "RIDE_CAR" ? 4500 : 2500);
    const min = t?.minFare ?? (type === "RIDE_CAR" ? 15000 : 8000);
    const surge = t?.surgeMultiplier ?? 1.0;
    return Math.max(min, Math.round((base + distanceKm * perKm) * surge));
  };

  const bikeFare = calcFare("RIDE_BIKE");
  const carFare = calcFare("RIDE_CAR");
  const selectedFare = serviceType === "RIDE_BIKE" ? bikeFare : carFare;
  const finalFare = Math.max(0, selectedFare - discountAmount);

  const handleSelectPlace = (place: {
    label: string;
    lat: number;
    lng: number;
  }) => {
    if (activeField === "pickup") {
      setPickup({ lat: place.lat, lng: place.lng, address: place.label });
      setActiveField("dropoff");
    } else {
      setDropoff({ lat: place.lat, lng: place.lng, address: place.label });
      setActiveField(null);
    }
    setQueryText("");
    setSuggestions([]);
  };

  const handleMapClick = async (latlng: LatLng) => {
    if (!pinMode) return;
    const addr = await reverseGeocodeNominatim(latlng.lat, latlng.lng);
    if (pinMode === "pickup") {
      setPickup({ ...latlng, address: addr });
    } else {
      setDropoff({ ...latlng, address: addr });
    }
    setPinMode(null);
    setActiveField(null);
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoMsg("");
    const res = await fetch("/api/promos/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: promoCode,
        serviceType,
        subtotal: selectedFare,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setDiscountAmount(0);
      setPromoMsg(data.error || "Promo tidak valid");
      return;
    }
    setDiscountAmount(data.discountAmount);
    setPromoMsg(`Hemat ${formatRupiah(data.discountAmount)}!`);
  };

  const handleOrder = async () => {
    if (!session) {
      router.push("/login");
      return;
    }
    if (!pickup || !dropoff) return;

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          paymentMethod,
          pickupAddress: pickup.address,
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          dropoffAddress: dropoff.address,
          dropoffLat: dropoff.lat,
          dropoffLng: dropoff.lng,
          distanceKm,
          durationMin,
          promoCode: discountAmount > 0 ? promoCode.toUpperCase() : null,
          routeGeometry: JSON.stringify(routeCoords),
          isSimulated,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal membuat pesanan");
        setSubmitting(false);
        return;
      }
      router.push(`/orders/${data.order.id}`);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan");
      setSubmitting(false);
    }
  };

  return (
    <MobileShell withBottomNav={false} className="h-screen overflow-hidden">
      {/* Fullscreen Map */}
      <div className="absolute inset-0">
        <MapView
          pickup={pickup}
          dropoff={dropoff}
          routeCoords={routeCoords}
          onMapClick={handleMapClick}
        />
      </div>

      {/* Top Floating Search Card */}
      <div className="relative z-20 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.back()}
            className="rounded-2xl bg-white/95 dark:bg-slate-900/95 shadow-md shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2 shadow-md border border-slate-200/70 dark:border-slate-800">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              {pinMode
                ? `Ketuk peta untuk pilih ${pinMode === "pickup" ? "Jemput" : "Tujuan"}`
                : "Pesan Perjalanan"}
            </p>
          </div>
        </div>

        {/* Address Inputs */}
        <div className="rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 shadow-lg border border-slate-200/70 dark:border-slate-800 space-y-2.5">
          {/* Pickup */}
          <div className="flex items-center gap-2.5">
            <div className="h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20 shrink-0" />
            <button
              type="button"
              onClick={() => setActiveField("pickup")}
              className="flex-1 text-left text-xs font-semibold truncate py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800"
            >
              {pickup?.address || "Pilih titik jemput..."}
            </button>
            <button
              type="button"
              onClick={() => setPinMode("pickup")}
              title="Pin di peta"
              className={`p-1.5 rounded-xl ${
                pinMode === "pickup"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              <Crosshair className="h-4 w-4" />
            </button>
          </div>

          {/* Dropoff */}
          <div className="flex items-center gap-2.5">
            <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
            <button
              type="button"
              onClick={() => setActiveField("dropoff")}
              className="flex-1 text-left text-xs font-semibold truncate py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {dropoff?.address || "Mau pergi ke mana?"}
            </button>
            <button
              type="button"
              onClick={() => setPinMode("dropoff")}
              title="Pin di peta"
              className={`p-1.5 rounded-xl ${
                pinMode === "dropoff"
                  ? "bg-rose-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              <Crosshair className="h-4 w-4" />
            </button>
          </div>

          {/* Search box when editing a field */}
          {activeField && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2"
            >
              <Input
                autoFocus
                placeholder={`Cari alamat ${
                  activeField === "pickup" ? "jemput" : "tujuan"
                }...`}
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                className="h-9 text-xs"
              />
              <div className="max-h-40 overflow-y-auto space-y-1">
                {suggestions.length > 0
                  ? suggestions.map((s) => (
                      <button
                        key={s.place_id}
                        type="button"
                        onClick={() =>
                          handleSelectPlace({
                            label: s.display_name.split(",").slice(0, 2).join(","),
                            lat: parseFloat(s.lat),
                            lng: parseFloat(s.lon),
                          })
                        }
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 text-xs flex items-start gap-2"
                      >
                        <Navigation className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{s.display_name}</span>
                      </button>
                    ))
                  : QUICK_PLACES.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => handleSelectPlace(q)}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 text-xs flex items-center gap-2 text-slate-600 dark:text-slate-300"
                      >
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{q.label}</span>
                      </button>
                    ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Draggable Bottom Sheet for Vehicle & Payment Selection */}
      <BottomSheet
        open={Boolean(pickup && dropoff && !activeField)}
        dismissible={false}
      >
        <div className="space-y-4">
          {/* Distance & Duration summary */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 font-semibold">
              <Route className="h-3.5 w-3.5 text-emerald-600" />
              {formatDistance(distanceKm)}
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <Clock className="h-3.5 w-3.5 text-emerald-600" />
              Estimasi {durationMin} menit
            </span>
          </div>

          {/* Vehicle Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                id: "RIDE_BIKE" as const,
                name: "RideBike",
                eta: "2-4 mnt",
                fare: bikeFare,
                icon: Bike,
              },
              {
                id: "RIDE_CAR" as const,
                name: "RideCar",
                eta: "4-7 mnt",
                fare: carFare,
                icon: Car,
              },
            ].map((v) => {
              const Icon = v.icon;
              const selected = serviceType === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setServiceType(v.id)}
                  className={`rounded-2xl p-3 text-left border-2 transition-all active:scale-[0.97] ${
                    selected
                      ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/50"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      className={`h-6 w-6 ${
                        selected ? "text-emerald-600" : "text-slate-500"
                      }`}
                    />
                    <span className="text-[10px] font-bold text-slate-400">
                      {v.eta}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                    {v.name}
                  </p>
                  <p className="text-sm font-extrabold text-emerald-600">
                    {formatRupiah(v.fare)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Promo Input */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Kode promo (cth: HEMAT50)"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="h-9 pl-9 text-xs uppercase"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleApplyPromo}
            >
              Pakai
            </Button>
          </div>
          {promoMsg && (
            <p
              className={`text-[11px] font-semibold ${
                discountAmount > 0 ? "text-emerald-600" : "text-rose-500"
              }`}
            >
              {promoMsg}
            </p>
          )}

          {/* Payment & Simulation Toggle */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setPaymentMethod("WALLET")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  paymentMethod === "WALLET"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-500"
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                YukPay
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  paymentMethod === "CASH"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-500"
                }`}
              >
                <Banknote className="h-3.5 w-3.5" />
                Tunai
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                Simulasi
              </span>
              <Switch checked={isSimulated} onCheckedChange={setIsSimulated} />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-500">{errorMsg}</p>
          )}

          <Button
            onClick={handleOrder}
            disabled={submitting}
            size="lg"
            className="w-full justify-between"
          >
            <span>{submitting ? "Memproses..." : `Pesan ${serviceType === "RIDE_BIKE" ? "RideBike" : "RideCar"}`}</span>
            <span className="font-extrabold">{formatRupiah(finalFare)}</span>
          </Button>
        </div>
      </BottomSheet>
    </MobileShell>
  );
}

export default function RidePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <RideBookingContent />
    </Suspense>
  );
}
