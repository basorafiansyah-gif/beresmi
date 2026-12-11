"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ClipboardList,
  MapPin,
  MessageSquare,
} from "lucide-react";
import type { ServiceRequestItem, UserRole } from "@/lib/types";
import { RequestStatusBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";
import { STATE_TRANSITION } from "@/lib/motion";

export function HistoryClient({
  requests,
  role,
}: {
  requests: ServiceRequestItem[];
  role: UserRole;
}) {
  const isProvider = role === "provider";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
          {isProvider ? "Riwayat Order Masuk" : "Riwayat Pesanan & Ulasan"}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {isProvider
            ? "Daftar pesanan jasa yang Anda terima dan selesaikan bersama customer."
            : "Pantau status pencarian, ruang chat aktif, serta ulasan pesanan Anda."}
        </p>
      </div>

      {requests.length === 0 ? (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
          <ClipboardList
            className="mx-auto h-10 w-10 text-[#64748B]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
            Belum Ada Riwayat Pesanan
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
            {isProvider
              ? "Aktifkan status Online di Dashboard Mitra untuk menerima permintaan layanan dari sekitar Anda."
              : "Mulai pencarian real-time di beranda untuk memanggil penyedia jasa terdekat."}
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
          {requests.map((item, idx) => {
            const actionHref =
              item.status === "accepted" || item.status === "completed"
                ? `/chat/${item.id}`
                : `/request/${item.id}/matching`;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ ...STATE_TRANSITION, delay: Math.min(idx * 0.04, 0.2) }}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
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
                            ? "Menunggu pesanan diterima"
                            : "Belum terhubung ke penyedia jasa"}
                    </h2>

                    <p className="flex items-center gap-1.5 text-xs text-[#475569] tabular-nums">
                      <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                      {item.customer_district} •{" "}
                      {new Date(item.created_at).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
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
                      {item.status === "accepted" ||
                      item.status === "completed" ? (
                        <>
                          <MessageSquare className="h-3.5 w-3.5" />
                          {item.status === "completed" &&
                          !isProvider &&
                          !item.review
                            ? "Beri Ulasan"
                            : "Buka Chat"}
                        </>
                      ) : (
                        <>
                          Detail Status
                          <ArrowRight className="h-3.5 w-3.5" />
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
