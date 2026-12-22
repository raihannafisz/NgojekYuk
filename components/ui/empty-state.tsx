import React from "react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "empty" | "error";
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  variant = "empty",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="mb-4 rounded-full bg-emerald-50 dark:bg-emerald-950/50 p-5">
        {variant === "error" ? (
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="32" cy="32" r="28" fill="#FEE2E2" />
            <path
              d="M32 20V34M32 42H32.02"
              stroke="#EF4444"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="32" cy="32" r="28" fill="#D1FAE5" />
            <rect
              x="20"
              y="22"
              width="24"
              height="20"
              rx="4"
              stroke="#059669"
              strokeWidth="3"
            />
            <path
              d="M26 30H38M26 36H34"
              stroke="#059669"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
