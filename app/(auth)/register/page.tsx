"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { ArrowLeft, User, Mail, Phone, Lock, Bike } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"CUSTOMER" | "DRIVER">("CUSTOMER");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    licenseNumber: "",
    vehicleType: "BIKE" as "BIKE" | "CAR",
    vehicleBrand: "",
    vehicleModel: "",
    plateNumber: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mendaftar");
        setLoading(false);
        return;
      }

      await signIn("credentials", {
        email: form.email,
        password: form.password,
        redirect: false,
      });

      router.push(role === "DRIVER" ? "/driver" : "/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  };

  return (
    <MobileShell withBottomNav={false} className="bg-white dark:bg-slate-950 px-6 py-6">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/login"
          className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold">Buat Akun Baru</h1>
          <p className="text-xs text-slate-500">Gabung dengan NGOJEKYUK</p>
        </div>
      </div>

      {/* Role Selector */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 mb-6">
        {(["CUSTOMER", "DRIVER"] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`relative py-2.5 text-xs font-bold rounded-xl transition-all ${
              role === r
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-slate-500"
            }`}
          >
            {role === r && (
              <motion.div
                layoutId="role-tab"
                className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {r === "CUSTOMER" ? <User className="h-4 w-4" /> : <Bike className="h-4 w-4" />}
              {r === "CUSTOMER" ? "Customer" : "Mitra Driver"}
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <User className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <Input
            placeholder="Nama Lengkap"
            className="pl-11"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div className="relative">
          <Mail className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <Input
            type="email"
            placeholder="Alamat Email"
            className="pl-11"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </div>

        <div className="relative">
          <Phone className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <Input
            type="tel"
            placeholder="Nomor HP (0812...)"
            className="pl-11"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <Input
            type="password"
            placeholder="Password (min. 6 karakter)"
            className="pl-11"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>

        {role === "DRIVER" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <p className="text-xs font-bold text-emerald-600">Data Kendaraan</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={form.vehicleType === "BIKE" ? "default" : "outline"}
                size="sm"
                onClick={() => setForm({ ...form, vehicleType: "BIKE" })}
              >
                Motor (Bike)
              </Button>
              <Button
                type="button"
                variant={form.vehicleType === "CAR" ? "default" : "outline"}
                size="sm"
                onClick={() => setForm({ ...form, vehicleType: "CAR" })}
              >
                Mobil (Car)
              </Button>
            </div>
            <Input
              placeholder="Nomor SIM (Contoh: SIM-C-123456)"
              value={form.licenseNumber}
              onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Merk (Honda)"
                value={form.vehicleBrand}
                onChange={(e) => setForm({ ...form, vehicleBrand: e.target.value })}
                required
              />
              <Input
                placeholder="Model (Vario 160)"
                value={form.vehicleModel}
                onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                required
              />
            </div>
            <Input
              placeholder="Plat Nomor (B 1234 XYZ)"
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              required
            />
          </motion.div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-600">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={loading}>
          {loading ? "Mendaftar..." : "Daftar Sekarang"}
        </Button>
      </form>
    </MobileShell>
  );
}
