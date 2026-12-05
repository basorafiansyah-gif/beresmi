"use client";

import React from "react";
import { motion } from "framer-motion";
import { BellRing, Check, Loader2, MapPin, X } from "lucide-react";
import type { IncomingOffer } from "@/lib/types";
import { formatCountdownMMSS } from "@/lib/format";
import { formatDistanceKm } from "@/lib/geo";
import { SPRING_CARD, SPRING_TACTILE } from "@/lib/motion";

interface IncomingOfferCardProps {
  offer: IncomingOffer;
  offerSecRemaining: number;
  responding: "accept" | "reject" | null;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingOfferCard({
  offer,
  offerSecRemaining,
  responding,
  onAccept,
  onReject,
}: IncomingOfferCardProps) {
  const isUrgent = offerSecRemaining > 0 && offerSecRemaining <= 15;

  return (
    <motion.section
      role="region"
      data-testid="incoming-offer-card"
      aria-label="Tawaran order masuk"
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.985 }}
      transition={SPRING_CARD}
      className="rounded-[14px] border-2 border-[#0F766E] bg-white p-5 shadow-md sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0F766E]">
            <BellRing className="h-5 w-5 animate-bounce" aria-hidden="true" />
          </span>
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
              Tawaran Masuk • Kandidat #{offer.attempt_order}
            </span>
            <h2 className="font-heading text-lg font-extrabold text-[#0F172A]">
              {offer.category}
            </h2>
          </div>
        </div>

        <div className="rounded-[10px] bg-[#FEE2E2] px-3.5 py-2 text-center">
          <span className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#DC2626]">
            {isUrgent && (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.35, 1, 0.35], scale: [0.9, 1.2, 0.9] }}
                transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                className="h-2 w-2 rounded-full bg-[#DC2626]"
              />
            )}
            Sisa Waktu
          </span>
          <span className="font-heading text-2xl font-extrabold text-[#DC2626] tabular-nums">
            {formatCountdownMMSS(offerSecRemaining)}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Customer
          </span>
          <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
            {offer.customer_name}
          </p>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Lokasi
          </span>
          <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-[#0F172A]">
            <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
            {offer.customer_district}
          </p>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Jarak Estimasi
          </span>
          <p className="mt-0.5 text-sm font-extrabold text-[#0F766E] tabular-nums">
            {formatDistanceKm(offer.distance_km)}
          </p>
        </div>
        <div className="sm:col-span-3">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Catatan Kebutuhan Customer
          </span>
          <p className="mt-1 text-sm text-[#0F172A]">{offer.notes}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <motion.button
          type="button"
          data-testid="reject-offer-btn"
          whileTap={{ scale: 0.97 }}
          transition={SPRING_TACTILE}
          onClick={onReject}
          disabled={responding !== null || offerSecRemaining <= 0}
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEE2E2] px-5 py-3 text-base font-bold text-[#DC2626] transition-colors hover:bg-[#FECACA] disabled:opacity-60"
        >
          {responding === "reject" ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <X className="h-5 w-5" />
          )}
          Tolak
        </motion.button>

        <motion.button
          type="button"
          data-testid="accept-offer-btn"
          whileTap={{ scale: 0.97 }}
          transition={SPRING_TACTILE}
          onClick={onAccept}
          disabled={responding !== null || offerSecRemaining <= 0}
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[10px] bg-[#16A34A] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#15803D] disabled:opacity-60"
        >
          {responding === "accept" ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Check className="h-5 w-5" />
          )}
          Terima Order
        </motion.button>
      </div>
    </motion.section>
  );
}
