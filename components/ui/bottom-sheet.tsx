"use client";

import * as React from "react";
import { motion, AnimatePresence, useDragControls, PanInfo } from "framer-motion";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onClose?: () => void;
  dismissible?: boolean;
  children: React.ReactNode;
  className?: string;
  overlay?: boolean;
}

export function BottomSheet({
  open,
  onClose,
  dismissible = true,
  children,
  className,
  overlay = false,
}: BottomSheetProps) {
  const dragControls = useDragControls();

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (dismissible && onClose && (info.offset.y > 100 || info.velocity.y > 500)) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {overlay && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismissible ? onClose : undefined}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] max-w-[480px] mx-auto"
            />
          )}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            drag={dismissible ? "y" : false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            className={cn(
              "fixed bottom-0 left-0 right-0 z-50 mx-auto w-full max-w-[480px] rounded-t-[28px] border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sheet px-5 pt-3 pb-6",
              className
            )}
          >
            {/* Drag Handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="mx-auto mb-4 h-1.5 w-12 cursor-grab active:cursor-grabbing rounded-full bg-slate-300 dark:bg-slate-700"
            />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
