"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  Star,
  Send,
  CheckCircle2,
  X,
  ShieldCheck,
  Receipt,
} from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { MapView } from "@/components/map/map-view";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupiah, formatDistance } from "@/lib/utils";

interface OrderDetail {
  id: string;
  orderCode: string;
  serviceType: string;
  status: string;
  paymentMethod: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropoffAddress: string;
  dropoffLat: number;
  dropoffLng: number;
  distanceKm: number;
  durationMin: number;
  baseFare: number;
  distanceFare: number;
  discountAmount: number;
  totalFare: number;
  routeGeometry: string | null;
  driver: {
    id: string;
    name: string;
    phone: string;
    driverProfile: {
      currentLat: number;
      currentLng: number;
      ratingAvg: number;
      vehicle: {
        type: "BIKE" | "CAR";
        brand: string;
        model: string;
        plateNumber: string;
        color: string;
      } | null;
    } | null;
  } | null;
  rating: {
    stars: number;
    tipAmount: number;
  } | null;
  items?: {
    id: string;
    name: string;
    quantity: number;
    price: number;
  }[];
}

interface ChatMsg {
  id: string;
  message: string;
  senderId: string;
  sender: { id: string; name: string; role: string };
}

const STATUS_LABELS: Record<string, { title: string; step: number }> = {
  SEARCHING: { title: "Mencari driver terdekat...", step: 0 },
  ACCEPTED: { title: "Driver ditemukan!", step: 1 },
  PICKING_UP: { title: "Driver menuju lokasi jemput", step: 2 },
  IN_PROGRESS: { title: "Dalam perjalanan ke tujuan", step: 3 },
  COMPLETED: { title: "Perjalanan selesai", step: 4 },
  CANCELLED: { title: "Pesanan dibatalkan", step: -1 },
};

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string })?.id;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatText, setChatText] = useState("");

  // Rating state
  const [stars, setStars] = useState(5);
  const [tipAmount, setTipAmount] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Initial fetch
  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.order) {
          setOrder(d.order);
          if (d.order.rating) setRatingSubmitted(true);
          if (d.order.chatMessages) setMessages(d.order.chatMessages);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Live SSE Stream
  useEffect(() => {
    const es = new EventSource(`/api/orders/${id}/stream`);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.order) {
          setOrder((prev) => ({ ...prev, ...payload.order }));
          if (
            payload.order.status === "COMPLETED" ||
            payload.order.status === "CANCELLED"
          ) {
            es.close();
          }
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [id]);

  // Poll chat when chat sheet is open
  useEffect(() => {
    if (!chatOpen) return;
    const loadChat = async () => {
      const res = await fetch(`/api/orders/${id}/chat`);
      if (res.ok) {
        const d = await res.json();
        setMessages(d.messages || []);
      }
    };
    loadChat();
    const t = setInterval(loadChat, 2000);
    return () => clearInterval(t);
  }, [chatOpen, id]);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText;
    setChatText("");
    const res = await fetch(`/api/orders/${id}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    if (res.ok) {
      const d = await res.json();
      setMessages((prev) => [...prev, d.message]);
    }
  };

  const handleCancel = async () => {
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED", note: "Dibatalkan oleh customer" }),
    });
    router.refresh();
  };

  const submitRating = async () => {
    const res = await fetch(`/api/orders/${id}/rating`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stars, tipAmount, comment }),
    });
    if (res.ok) {
      setRatingSubmitted(true);
    }
  };

  if (loading || !order) {
    return (
      <MobileShell withBottomNav={false} className="p-5 space-y-4">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-32 w-full rounded-3xl" />
        <Skeleton className="h-24 w-full rounded-3xl" />
      </MobileShell>
    );
  }

  let routeCoords: [number, number][] = [];
  if (order.routeGeometry) {
    try {
      routeCoords = JSON.parse(order.routeGeometry);
    } catch {
      routeCoords = [];
    }
  }

  const driverPos = order.driver?.driverProfile
    ? {
        lat: order.driver.driverProfile.currentLat,
        lng: order.driver.driverProfile.currentLng,
      }
    : null;

  const statusMeta = STATUS_LABELS[order.status] || {
    title: order.status,
    step: 0,
  };

  return (
    <MobileShell withBottomNav={false} className="h-screen overflow-hidden">
      {/* Map Area */}
      <div className="relative h-[56vh] w-full">
        <MapView
          pickup={{ lat: order.pickupLat, lng: order.pickupLng }}
          dropoff={{ lat: order.dropoffLat, lng: order.dropoffLng }}
          driverPos={driverPos}
          driverType={order.driver?.driverProfile?.vehicle?.type || "BIKE"}
          routeCoords={routeCoords}
        />

        {/* Floating Top Bar */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/")}
            className="rounded-2xl bg-white/95 dark:bg-slate-900/95 shadow-md"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Badge className="bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white shadow-md px-3.5 py-1.5 text-xs">
            {order.orderCode}
          </Badge>
        </div>

        {/* Radar Searching Overlay */}
        <AnimatePresence>
          {order.status === "SEARCHING" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 bg-emerald-950/35 backdrop-blur-[2px] flex flex-col items-center justify-center"
            >
              <div className="relative flex items-center justify-center">
                {[0, 1, 2].map((ring) => (
                  <motion.div
                    key={ring}
                    initial={{ scale: 0.6, opacity: 0.8 }}
                    animate={{ scale: 2.5, opacity: 0 }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      delay: ring * 0.7,
                      ease: "easeOut",
                    }}
                    className="absolute h-24 w-24 rounded-full border-2 border-emerald-400 bg-emerald-400/20"
                  />
                ))}
                <div className="relative z-10 h-16 w-16 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xl border-4 border-white">
                  <span className="text-2xl">🛵</span>
                </div>
              </div>
              <p className="mt-8 rounded-full bg-white dark:bg-slate-900 px-4 py-1.5 text-xs font-bold shadow-lg">
                Mencari driver di sekitarmu...
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Panel */}
      <div className="relative z-20 -mt-6 flex-1 rounded-t-[28px] bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 shadow-sheet px-5 pt-5 pb-6 overflow-y-auto">
        {/* Status Header & Progress Steps */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              {order.serviceType.replace("_", " ")}
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {statusMeta.title}
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {formatDistance(order.distanceKm)} • {order.durationMin} mnt
          </span>
        </div>

        {statusMeta.step >= 0 && (
          <div className="grid grid-cols-4 gap-1.5 mb-5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-colors ${
                  statusMeta.step >= s
                    ? "bg-emerald-600"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            ))}
          </div>
        )}

        {/* Driver Info Card */}
        {order.driver && (
          <div className="rounded-3xl bg-slate-50 dark:bg-slate-800/70 p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white font-extrabold flex items-center justify-center text-lg">
                {order.driver.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {order.driver.name}
                  </p>
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {order.driver.driverProfile?.vehicle?.brand}{" "}
                  {order.driver.driverProfile?.vehicle?.model} •{" "}
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {order.driver.driverProfile?.vehicle?.plateNumber}
                  </span>
                </p>
                <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 mt-0.5">
                  <Star className="h-3 w-3 fill-amber-500" />
                  <span>{order.driver.driverProfile?.ratingAvg.toFixed(1)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={`tel:${order.driver.phone}`}
                className="h-10 w-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-600 active:scale-95 transition"
              >
                <Phone className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center active:scale-95 transition"
              >
                <MessageCircle className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Completed: Rating & Receipt */}
        {order.status === "COMPLETED" && (
          <div className="space-y-4">
            {!ratingSubmitted ? (
              <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 space-y-3">
                <p className="text-xs font-extrabold text-center text-slate-900 dark:text-white">
                  Beri Rating & Tip untuk Driver
                </p>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      className="active:scale-90 transition"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          n <= stars
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300 dark:text-slate-700"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 5000, 10000, 20000].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTipAmount(t)}
                      className={`py-1.5 rounded-xl text-[11px] font-bold border ${
                        tipAmount === t
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {t === 0 ? "Tanpa Tip" : formatRupiah(t)}
                    </button>
                  ))}
                </div>
                <Input
                  placeholder="Tulis ulasan singkat..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="h-9 text-xs"
                />
                <Button onClick={submitRating} size="sm" className="w-full">
                  Kirim Penilaian
                </Button>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 p-3 flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Terima kasih atas penilaianmu!</span>
              </div>
            )}

            {/* Receipt Summary */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white mb-2">
                <Receipt className="h-4 w-4 text-emerald-600" />
                <span>Ringkasan Struk</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tarif Dasar</span>
                <span>{formatRupiah(order.baseFare)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Biaya Jarak ({formatDistance(order.distanceKm)})</span>
                <span>{formatRupiah(order.distanceFare)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Diskon Promo</span>
                  <span>-{formatRupiah(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Total ({order.paymentMethod})</span>
                <span className="text-emerald-600">
                  {formatRupiah(order.totalFare)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Cancel button while searching */}
        {order.status === "SEARCHING" && (
          <Button
            variant="outline"
            onClick={handleCancel}
            className="w-full text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            Batalkan Pesanan
          </Button>
        )}
      </div>

      {/* Chat Bottom Sheet */}
      <BottomSheet open={chatOpen} onClose={() => setChatOpen(false)} overlay>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold">
            Chat dengan {order.driver?.name || "Driver"}
          </h3>
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-56 overflow-y-auto space-y-2 mb-3 pr-1">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-12">
              Belum ada pesan. Sapa drivermu!
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === currentUserId;
              return (
                <div
                  key={m.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                      mine
                        ? "bg-emerald-600 text-white rounded-br-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm"
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <form onSubmit={sendChat} className="flex gap-2">
          <Input
            placeholder="Tulis pesan..."
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            className="h-10 text-xs"
          />
          <Button type="submit" size="icon" className="shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </BottomSheet>
    </MobileShell>
  );
}
