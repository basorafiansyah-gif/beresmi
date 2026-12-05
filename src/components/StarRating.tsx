"use client";

import React from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { SPRING_TACTILE } from "@/lib/motion";

export function StarDisplay({
  rating,
  count,
  size = "sm",
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const hasReviews = typeof count === "number" ? count > 0 : rating > 0;
  const iconClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <span className="inline-flex items-center gap-1 text-sm tabular-nums">
      <Star
        className={`${iconClass} ${
          hasReviews
            ? "fill-[#F59E0B] text-[#F59E0B]"
            : "fill-transparent text-[#CBD5E1]"
        }`}
        aria-hidden="true"
      />
      {hasReviews ? (
        <>
          <span className="font-semibold text-[#0F172A]">
            {rating.toFixed(1)}
          </span>
          {typeof count === "number" ? (
            <span className="text-[#64748B]">({count})</span>
          ) : null}
        </>
      ) : (
        <span className="text-xs font-medium text-[#64748B]">Baru</span>
      )}
    </span>
  );
}

export function StarPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Pilih rating bintang">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <motion.button
            key={star}
            type="button"
            disabled={disabled}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            animate={{ scale: active ? 1.06 : 1 }}
            transition={SPRING_TACTILE}
            onClick={() => onChange(star)}
            aria-label={`${star} bintang`}
            aria-checked={value === star}
            role="radio"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-transparent transition-colors hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] disabled:opacity-50"
          >
            <Star
              className={`h-7 w-7 transition-colors ${
                active
                  ? "fill-[#F59E0B] text-[#F59E0B]"
                  : "fill-transparent text-[#CBD5E1]"
              }`}
            />
          </motion.button>
        );
      })}
    </div>
  );
}
