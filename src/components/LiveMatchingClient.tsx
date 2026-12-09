"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  MapPin,
  RefreshCw,
  XCircle,
} from "lucide-react";
import type { ServiceRequestItem } from "@/lib/types";
import { RequestStatusBadge } from "./StatusBadge";

interface LiveMatchingClientProps {
  initialRequest: ServiceRequestItem;
  initialServerNow?: string;
}

export function LiveMatchingClient({
  initialRequest,
}: LiveMatchingClientProps) {
  const router = useRouter();

  const [request, setRequest] = useState<ServiceRequestItem>(initialRequest);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pollStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        request?: ServiceRequestItem;
      };
      if (data.request) {
        setRequest(data.request);
        if (
          data.request.status === "accepted" ||
          data.request.status === "completed"
        ) {
          router.replace(`/chat/${data.request.id}`);
        }
      }
    } catch {
      // Transient network error while polling; keep retrying
    }
  }, [request.id, router]);

  useEffect(() => {
    if (request.status === "accepted" || request.status === "completed") {
      router.replace(`/chat/${request.id}`);
      return;
    }
    if (request.status !== "searching") return;

    const pollTimer = setInterval(() => {
      void pollStatus();
    }, 1500);

    return () => {
      clearInterval(pollTimer);
    };
  }, [request.status, request.id, pollStatus, router]);

  async function handleCancel() {
    setCancelling(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/requests/${request.id}/cancel`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal membatalkan pesanan.");
        void pollStatus();
        return;
      }
      setRequest((prev) => ({ ...prev, status: "cancelled" }));
    } catch {
      setErrorMsg("Koneksi gagal saat membatalkan pesanan.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
            {request.category}
          </span>
          <RequestStatusBadge status={request.status} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {/* Simple Waiting State */}
          {request.status === "searching" && (
            <motion.div
              key="searching"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={STATE_TRANSITION}
              className="mt-5 space-y-5"
            >
              <div className="flex flex-col items-center rounded-2xl border border-[#D1FAE5] bg-[#F0FDF4] px-5 py-7 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D1FAE5] bg-white text-[#047857]">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                </span>
                <h1 className="mt-4 font-heading text-xl font-extrabold text-[#0F172A]">
                  Menunggu pesanan diterima...
                </h1>
                <p className="mt-1.5 max-w-md text-sm text-[#475569]">
                  Pesanan Anda sudah masuk. Begitu penyedia jasa menerima, Anda akan langsung diarahkan ke ruang chat.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D1FAE5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#047857]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Mohon tetap di halaman ini atau pantau lewat Riwayat
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
                >
                  {errorMsg}
                </div>
              )}

              <motion.button
                type="button"
                data-testid="cancel-search-btn"
                whileTap={{ scale: 0.985 }}
                transition={SPRING_TACTILE}
                onClick={handleCancel}
                disabled={cancelling}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-white px-4 py-2.5 text-sm font-bold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
              >
                {cancelling ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Batalkan Pesanan
              </motion.button>
            </motion.div>
          )}

          {/* Accepted Redirecting State */}
          {request.status === "accepted" && (
            <motion.div
              key="accepted"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={STATE_TRANSITION}
              className="mt-6 space-y-4 py-4 text-center"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#047857]" />
              <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                Pesanan Diterima!
              </h1>
              <p className="text-sm text-[#475569]">
                Mengarahkan Anda ke ruang In-App Chat bersama penyedia jasa...
              </p>
              <Link
                href={`/chat/${request.id}`}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
              >
                Buka Ruang Chat
              </Link>
            </motion.div>
          )}

          {/* No Provider Available State */}
          {request.status === "no_provider_available" && (
            <motion.div
              key="no_provider_available"
              data-testid="no-provider-state"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={STATE_TRANSITION}
              className="mt-6 space-y-4 py-4 text-center"
            >
              <AlertCircle
                className="mx-auto h-12 w-12 text-[#DC2626]"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-heading text-xl font-extrabold text-[#0F172A]">
                  Sedang tidak ada penyedia jasa saat ini
                </h1>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
                  Belum ada penyedia jasa untuk layanan {request.category} yang dapat menerima pesanan Anda saat ini. Silakan coba beberapa saat lagi.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
              >
                <RefreshCw className="h-4 w-4" />
                Coba Pesan Lagi
              </Link>
            </motion.div>
          )}

          {/* Cancelled State */}
          {request.status === "cancelled" && (
            <motion.div
              key="cancelled"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={STATE_TRANSITION}
              className="mt-6 space-y-4 py-4 text-center"
            >
              <XCircle className="mx-auto h-12 w-12 text-[#64748B]" />
              <div>
                <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                  Pesanan Dibatalkan
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Anda telah membatalkan pesanan jasa ini.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
              >
                Buat Pesanan Baru
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Request Summary & Customer Condition Photo Card */}
      <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Detail Permintaan Anda
          </h2>
          <div className="mt-2.5 space-y-1.5 text-sm">
            <p className="flex items-center gap-1.5 font-medium text-[#0F172A]">
              <MapPin className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{request.customer_district}</span>
            </p>
            <p className="text-[#475569]">{request.notes}</p>
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Foto Kondisi yang Dikirim
          </h3>
          {request.photo_url ? (
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={request.photo_url}
                alt="Foto kondisi pesanan yang dikirim customer"
                className="max-h-72 w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#64748B]">
              <ImageIcon className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
              <span>Tidak ada foto kondisi yang dilampirkan pada pesanan ini.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
