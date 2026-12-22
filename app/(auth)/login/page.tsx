"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { Bike, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (res?.error) {
      setError(res.error);
      return;
    }

    if (email.includes("admin")) {
      router.push("/admin");
    } else if (email.includes("driver")) {
      router.push("/driver");
    } else {
      router.push("/");
    }
    router.refresh();
  };

  const quickLogin = async (demoEmail: string, targetPath: string) => {
    setError("");
    setLoading(true);
    const res = await signIn("credentials", {
      email: demoEmail,
      password: "password123",
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.push(targetPath);
    router.refresh();
  };

  return (
    <MobileShell withBottomNav={false} className="bg-white dark:bg-slate-950 px-6 py-8 justify-between">
      <div>
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8"
        >
          <div className="h-12 w-12 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/30">
            <Bike className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              NGOJEKYUK
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Super-App Transportasi & On-Demand
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Selamat Datang Kembali
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Masuk untuk mulai memesan atau menerima order.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  type="email"
                  placeholder="nama@email.com"
                  className="pl-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  className="pl-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Memproses..." : "Masuk"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-8 rounded-3xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-3">
              <Sparkles className="h-4 w-4" />
              <span>Demo Cepat (1-Klik Login)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => quickLogin("budi@ngojekyuk.id", "/")}
                className="text-xs"
              >
                Customer
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => quickLogin("driver1@ngojekyuk.id", "/driver")}
                className="text-xs"
              >
                Driver
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => quickLogin("admin@ngojekyuk.id", "/admin")}
                className="text-xs"
              >
                Admin
              </Button>
            </div>
          </div>
        </motion.div>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-bold text-emerald-600 hover:underline"
        >
          Daftar Sekarang
        </Link>
      </p>
    </MobileShell>
  );
}
