"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  MessageSquare,
  Star,
} from "lucide-react";
import type { ServiceRequestItem, UserRole } from "@/lib/types";
import { RequestStatusBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";

export function HistoryClient({
  requests,
  role,
}: {
  requests: ServiceRequestItem[];
  role: UserRole;
}) {
  const isProvider = role === "provider";

  const ongoingRequests = requests.filter(
    (r) => r.status === "searching" || r.status === "accepted"
  );
  const finishedRequests = requests.filter(
    (r) =>
      r.status === "completed" ||
      r.status === "cancelled" ||
      r.status === "no_provider_available"
  );

  const [activeTab, setActiveTab] = useState<"ongoing" | "finished">(
    ongoingRequests.length > 0 ? "ongoing" : "finished"
  );

  const visibleRequests =
    activeTab === "ongoing" ? ongoingRequests : finishedRequests;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            {isProvider ? "Riwayat Order Masuk" : "Riwayat Pesanan"}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {isProvider
              ? "Pantau pesanan aktif di ruang chat dan arsip order yang sudah Anda selesaikan."
              : "Pantau pesanan yang sedang berlangsung, buka ruang chat aktif, dan lihat riwayat ulasan."}
          </p>
        </div>

        {/* 2-Tab Segmented Switcher: Berlangsung & Selesai */}
        <div
          role="tablist"
          aria-label="Filter status riwayat pesanan"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-[#E2E8F0] bg-[#F1F5F9] p-1 sm:w-80 sm:shrink-0"
        >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ongoing"}
          onClick={() => setActiveTab("ongoing")}
          className={`relative inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
            activeTab === "ongoing"
              ? "text-[#047857]"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          {activeTab === "ongoing" && (
            <motion.span
              layoutId="history-tab-pill"
              transition={SPRING_TACTILE}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-white shadow-xs"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            Berlangsung
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                ongoingRequests.length > 0
                  ? "bg-[#ECFDF5] text-[#047857]"
                  : "bg-[#E2E8F0] text-[#475569]"
              }`}
            >
              {ongoingRequests.length}
            </span>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "finished"}
          onClick={() => setActiveTab("finished")}
          className={`relative inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
            activeTab === "finished"
              ? "text-[#047857]"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          {activeTab === "finished" && (
            <motion.span
              layoutId="history-tab-pill"
              transition={SPRING_TACTILE}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-white shadow-xs"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Selesai
            <span className="rounded-full bg-[#E2E8F0] px-2 py-0.5 text-xs font-extrabold text-[#475569] tabular-nums">
              {finishedRequests.length}
            </span>
          </span>
        </button>
      </div>
      </div>

      {visibleRequests.length === 0 ? (
        <section className="surface-card rounded-2xl p-8 text-center">
          <ClipboardList
            className="mx-auto h-10 w-10 text-[#64748B]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
            {activeTab === "ongoing"
              ? "Tidak Ada Pesanan Berlangsung"
              : "Belum Ada Riwayat Selesai"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
            {activeTab === "ongoing"
              ? isProvider
                ? "Aktifkan status Online di Dashboard Mitra untuk mulai menerima order baru."
                : "Mulai pesan jasa dari Beranda untuk memanggil teknisi atau tukang terdekat."
              : "Pesanan yang telah selesai atau dibatalkan akan tersimpan di sini."}
          </p>
          <Link
            href={isProvider ? "/provider/dashboard" : "/"}
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            {isProvider ? "Ke Dashboard Mitra" : "Pesan Jasa Sekarang"}
          </Link>
        </section>
      ) : (
        <div className="space-y-3">
          {visibleRequests.map((item, idx) => {
            const isChatReady =
              item.status === "accepted" || item.status === "completed";
            const actionHref = isChatReady
              ? `/chat/${item.id}`
              : `/request/${item.id}/matching`;
            const needsReview =
              item.status === "completed" && !isProvider && !item.review;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...STATE_TRANSITION,
                  delay: Math.min(idx * 0.04, 0.16),
                }}
                className={`surface-card rounded-2xl p-4 sm:p-5 ${
                  item.status === "accepted"
                    ? "border-l-4 border-l-[#047857]"
                    : item.status === "searching"
                      ? "border-l-4 border-l-[#EA580C]"
                      : ""
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                        {item.category}
                      </span>
                      <RequestStatusBadge status={item.status} />
                    </div>

                    <h2 className="font-heading text-base font-bold text-[#0F172A]">
                      {isProvider
                        ? `Customer: ${item.customer_name ?? "Pelanggan"}`
                        : item.matched_provider
                          ? item.matched_provider.business_name
                          : item.status === "searching"
                            ? "Menunggu konfirmasi mitra"
                            : "Belum terhubung ke penyedia jasa"}
                    </h2>

                    <p className="flex items-center gap-1.5 text-xs text-[#475569] tabular-nums">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[#047857]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {item.customer_district} •{" "}
                        {new Date(item.created_at).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </p>

                    <p className="text-sm text-[#475569]">{item.notes}</p>

                    {item.photo_url && (
                      <div className="mt-2 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] sm:max-w-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.photo_url}
                          alt="Foto kondisi pesanan"
                          className="h-32 w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    <Link
                      href={actionHref}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46] sm:w-auto"
                    >
                      {isChatReady ? (
                        needsReview ? (
                          <>
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            Beri Ulasan
                          </>
                        ) : (
                          <>
                            <MessageSquare
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {item.status === "accepted"
                              ? "Buka Ruang Chat"
                              : "Lihat Chat"}
                          </>
                        )
                      ) : (
                        <>
                          {item.status === "searching"
                            ? "Pantau Status"
                            : "Detail Status"}
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </Link>
                  </div>
                </div>

                {item.review && (
                  <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                        Ulasan Customer
                      </span>
                      <StarDisplay rating={item.review.rating} />
                    </div>
                    <p className="mt-1 text-xs text-[#0F172A]">
                      {item.review.comment}
                    </p>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
