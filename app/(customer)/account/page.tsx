"use client";

import React from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Moon, Sun, LogOut, Shield, Bike, User as UserIcon } from "lucide-react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/store/useAppStore";

export default function AccountPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useAppStore();
  const user = session?.user as
    | { name?: string; email?: string; role?: string; phone?: string }
    | undefined;

  return (
    <MobileShell>
      <div className="p-5 space-y-5">
        <h1 className="text-xl font-extrabold">Akun Saya</h1>

        {session ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex items-center gap-4 shadow-soft">
            <div className="h-14 w-14 rounded-2xl bg-emerald-600 text-white font-extrabold text-xl flex items-center justify-center">
              {user?.name?.charAt(0) || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold truncate">{user?.name}</h2>
                <Badge>{user?.role}</Badge>
              </div>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 text-center space-y-3">
            <UserIcon className="h-10 w-10 mx-auto text-slate-400" />
            <p className="text-sm font-bold">Belum masuk ke akun</p>
            <Button onClick={() => router.push("/login")} className="w-full">
              Masuk / Daftar
            </Button>
          </div>
        )}

        {/* Settings */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {darkMode ? (
                <Moon className="h-5 w-5 text-emerald-600" />
              ) : (
                <Sun className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold">Mode Gelap</p>
                <p className="text-[11px] text-slate-400">
                  Tampilan nyaman di malam hari
                </p>
              </div>
            </div>
            <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
          </div>

          {user?.role === "DRIVER" && (
            <Link href="/driver" className="p-4 flex items-center gap-3">
              <Bike className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-bold">Dashboard Mitra Driver</span>
            </Link>
          )}

          {user?.role === "ADMIN" && (
            <Link href="/admin" className="p-4 flex items-center gap-3">
              <Shield className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-bold">Buka Panel Admin</span>
            </Link>
          )}
        </div>

        {session && (
          <Button
            variant="outline"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full text-rose-600 border-rose-200"
          >
            <LogOut className="h-4 w-4" />
            Keluar Akun
          </Button>
        )}
      </div>

      <BottomNav role={user?.role} />
    </MobileShell>
  );
}
