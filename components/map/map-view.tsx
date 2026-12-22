"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export const MapView = dynamic(() => import("./live-map"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-full w-full rounded-none bg-slate-200 dark:bg-slate-800" />
  ),
});
