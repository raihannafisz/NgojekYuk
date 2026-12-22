"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Clock, Wallet, User, Bike, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const CUSTOMER_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Aktivitas", href: "/orders", icon: Clock },
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "Akun", href: "/account", icon: User },
];

const DRIVER_NAV: NavItem[] = [
  { label: "Orderan", href: "/driver", icon: Bike },
  { label: "Riwayat", href: "/driver/history", icon: Clock },
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "Akun", href: "/account", icon: User },
];

export function BottomNav({ role = "CUSTOMER" }: { role?: string }) {
  const pathname = usePathname();
  const items = role === "DRIVER" ? DRIVER_NAV : CUSTOMER_NAV;

  if (role === "ADMIN") {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[480px] border-t border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg px-4 py-2">
        <div className="flex items-center justify-around">
          {[
            { label: "Home", href: "/", icon: Home },
            { label: "Admin", href: "/admin", icon: LayoutDashboard },
            { label: "Akun", href: "/account", icon: User },
          ].map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex flex-col items-center gap-1 px-4 py-1.5"
              >
                {active && (
                  <motion.div
                    layoutId="nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-5 w-5 transition-colors",
                    active
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400 dark:text-slate-500"
                  )}
                />
                <span
                  className={cn(
                    "relative z-10 text-[11px] font-semibold",
                    active
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[480px] border-t border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg px-3 py-2">
      <div className="grid grid-cols-4 gap-1">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl active:scale-95 transition-transform"
            >
              {active && (
                <motion.div
                  layoutId="nav-pill"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-x-2 inset-y-0 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70"
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 h-5 w-5 transition-colors",
                  active
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-400 dark:text-slate-500"
                )}
              />
              <span
                className={cn(
                  "relative z-10 text-[11px] font-semibold",
                  active
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-slate-500 dark:text-slate-400"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
