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
  const offerRatio = Math.max(0, Math.min(1, offerSecRemaining / 60));

  return (
    <motion.section
      role="region"
      data-testid="incoming-offer-card"
      aria-label="Tawaran order masuk"
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.985 }}
      transition={SPRING_CARD}
      className="rounded-2xl border-2 border-[#047857] bg-white p-5 shadow-md shadow-[#047857]/10 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] text-[#047857]">
            <BellRing className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-[#047857]">
              Tawaran Masuk • Kandidat #{offer.attempt_order}
            </span>
            <h2 className="font-heading text-lg font-extrabold text-[#0F172A]">
              {offer.category}
            </h2>
          </div>
        </div>

        <div
          className={`min-w-[116px] rounded-xl border px-3.5 py-2 text-center ${
            isUrgent
              ? "border-[#FECACA] bg-[#FEE2E2]"
              : "border-[#FED7AA] bg-[#FFF7ED]"
          }`}
        >
          <span
            className={`flex items-center justify-center gap-1.5 text-xs font-bold ${
              isUrgent ? "text-[#B91C1C]" : "text-[#C2410C]"
            }`}
          >
            {isUrgent && (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                className="h-2 w-2 rounded-full bg-[#DC2626]"
              />
            )}
            Sisa Waktu
          </span>
          <span
            className={`font-heading text-2xl font-extrabold tabular-nums ${
              isUrgent ? "text-[#B91C1C]" : "text-[#C2410C]"
            }`}
          >
            {formatCountdownMMSS(offerSecRemaining)}
          </span>
        </div>
      </div>

      {/* 60-Second GPU Progress Bar */}
      <div
        aria-hidden="true"
        className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
      >
        <motion.div
          style={{ transformOrigin: "left" }}
          animate={{ scaleX: offerRatio }}
          transition={{ duration: 0.4, ease: "linear" }}
          className={`h-full w-full ${
            isUrgent ? "bg-[#DC2626]" : "bg-[#047857]"
          }`}
        />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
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
            <MapPin className="h-3.5 w-3.5 text-[#047857]" />
            {offer.customer_district}
          </p>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Jarak Estimasi
          </span>
          <p className="mt-0.5 text-sm font-extrabold text-[#047857] tabular-nums">
            {formatDistanceKm(offer.distance_km)}
          </p>
        </div>
        <div className="sm:col-span-3">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Catatan Kebutuhan Customer
          </span>
          <p className="mt-1 text-sm text-[#0F172A]">{offer.notes}</p>
        </div>
        {offer.photo_url && (
          <div className="border-t border-[#E2E8F0] pt-3 sm:col-span-3">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Foto Kondisi dari Customer
            </span>
            <div className="mt-2 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={offer.photo_url}
                alt={`Foto kondisi dari ${offer.customer_name}`}
                className="max-h-60 w-full object-contain"
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          data-testid="reject-offer-btn"
          whileTap={{ scale: 0.97 }}
          transition={SPRING_TACTILE}
          onClick={onReject}
          disabled={responding !== null || offerSecRemaining <= 0}
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70 disabled:opacity-60 sm:text-base"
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
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 sm:text-base"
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
