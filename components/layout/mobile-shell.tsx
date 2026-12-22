"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface MobileShellProps {
  children: React.ReactNode;
  className?: string;
  withBottomNav?: boolean;
}

export function MobileShell({
  children,
  className,
  withBottomNav = true,
}: MobileShellProps) {
  return (
    <div className="min-h-screen w-full bg-slate-100 dark:bg-slate-950 flex justify-center">
      <div
        className={cn(
          "relative w-full max-w-[480px] min-h-screen bg-slate-50 dark:bg-[#0b1120] shadow-2xl shadow-slate-900/10 dark:shadow-black/50 flex flex-col overflow-x-hidden",
          withBottomNav && "pb-24",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}
