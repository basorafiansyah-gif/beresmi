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
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  XCircle,
} from "lucide-react";
import type { ServiceRequestItem } from "@/lib/types";
import { formatCountdownMMSS } from "@/lib/format";
import { formatDistanceKm } from "@/lib/geo";
import { RequestStatusBadge } from "./StatusBadge";

interface LiveMatchingClientProps {
  initialRequest: ServiceRequestItem;
  initialServerNow: string;
}

export function LiveMatchingClient({
  initialRequest,
  initialServerNow,
}: LiveMatchingClientProps) {
  const router = useRouter();

  const [request, setRequest] = useState<ServiceRequestItem>(initialRequest);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(
    () => Date.parse(initialServerNow) - Date.now()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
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
        server_now?: string;
      };
      if (data.server_now) {
        setClockOffsetMs(Date.parse(data.server_now) - Date.now());
      }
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

    const tickTimer = setInterval(() => {
      setNowMs(Date.now());
    }, 500);

    return () => {
      clearInterval(pollTimer);
      clearInterval(tickTimer);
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
        setErrorMsg(data.error ?? "Gagal membatalkan pencarian.");
        void pollStatus();
        return;
      }
      setRequest((prev) => ({ ...prev, status: "cancelled" }));
    } catch {
      setErrorMsg("Koneksi gagal saat membatalkan pencarian.");
    } finally {
      setCancelling(false);
    }
  }

  const adjustedNow = nowMs + clockOffsetMs;
  const totalSecRemaining =
    (Date.parse(request.search_expires_at) - adjustedNow) / 1000;
  const currentAttempt = request.current_attempt;
  const candidateSecRemaining =
    currentAttempt && currentAttempt.status === "pending"
      ? (Date.parse(currentAttempt.expires_at) - adjustedNow) / 1000
      : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#C2410C]">
            {request.category}
          </span>
          <RequestStatusBadge status={request.status} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {/* Searching State */}
          {request.status === "searching" && (
            <motion.div
              key="searching"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={STATE_TRANSITION}
              className="mt-5 space-y-5"
            >
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] text-[#EA580C]">
                <Radio className="h-6 w-6 animate-pulse" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-heading text-xl font-extrabold text-[#1C1917]">
                  Mencari Penyedia Jasa Terdekat...
                </h1>
                <p className="mt-1 text-sm text-[#57534E]">
                  Permintaan Anda dikirim bergiliran ke maksimal 3 penyedia jasa terdekat (60 detik per kandidat).
                </p>
              </div>
            </div>

            {/* Dual Countdown Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAF8F5] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#78716C]">
                    Timer Kandidat Saat Ini
                  </span>
                  {candidateSecRemaining <= 15 && candidateSecRemaining > 0 && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.15, 0.9] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                      className="h-2.5 w-2.5 rounded-full bg-[#DC2626]"
                    />
                  )}
                </div>
                <p
                  className={`mt-1.5 font-heading text-3xl font-extrabold tabular-nums ${
                    candidateSecRemaining <= 15
                      ? "text-[#DC2626]"
                      : "text-[#EA580C]"
                  }`}
                >
                  {formatCountdownMMSS(candidateSecRemaining)}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  {currentAttempt
                    ? `Menghubungi kandidat #${currentAttempt.attempt_order} dari 3`
                    : "Menyiapkan kandidat berikutnya..."}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAF8F5] p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-[#78716C]">
                  Batas Total Pencarian (3 Menit)
                </span>
                <p className="mt-1.5 flex items-center gap-2 font-heading text-3xl font-extrabold text-[#1C1917] tabular-nums">
                  <Clock className="h-6 w-6 text-[#78716C]" aria-hidden="true" />
                  {formatCountdownMMSS(totalSecRemaining)}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Otomatis dialihkan ke chat begitu diterima
                </p>
              </div>
            </div>

            {/* Vertical Timeline Candidate Stepper */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#78716C]">
                Status Penawaran Kandidat
              </h2>
              <ol className="relative space-y-3 pl-9">
                <span
                  aria-hidden="true"
                  className="absolute bottom-5 left-3.5 top-5 w-0.5 bg-[#E7E5E4]"
                />
                {[1, 2, 3].map((step) => {
                  const attempt = request.attempts?.find(
                    (a) => a.attempt_order === step
                  );
                  const isPending = attempt?.status === "pending";
                  const isAccepted = attempt?.status === "accepted";
                  const isRejected = attempt?.status === "rejected";
                  const isExpired = attempt?.status === "expired";

                  const nodeClass = isPending
                    ? "border-[#EA580C] bg-[#EA580C] text-white ring-4 ring-[#FFEDD5]"
                    : isAccepted
                      ? "border-[#15803D] bg-[#15803D] text-white"
                      : isRejected
                        ? "border-[#FECACA] bg-[#FEE2E2] text-[#DC2626]"
                        : isExpired
                          ? "border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]"
                          : "border-[#E7E5E4] bg-[#FAF8F5] text-[#78716C]";

                  return (
                    <li key={step} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-9 top-3.5 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-extrabold tabular-nums transition-colors ${nodeClass}`}
                      >
                        {step}
                      </span>
                      <div
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors ${
                          isPending
                            ? "border-[#F97316] bg-[#FFF7ED]"
                            : "border-[#E7E5E4] bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#1C1917]">
                            Kandidat #{step}
                          </span>
                          {attempt ? (
                            <p className="truncate text-xs text-[#57534E] tabular-nums">
                              {attempt.provider_business_name} •{" "}
                              {formatDistanceKm(attempt.distance_km)}
                            </p>
                          ) : (
                            <p className="text-xs text-[#78716C]">
                              Menunggu giliran jika kandidat sebelumnya menolak/habis waktu
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 text-xs font-bold">
                          {!attempt && (
                            <span className="text-[#78716C]">Antrean</span>
                          )}
                          {isPending && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEDD5] px-2.5 py-1 text-[#C2410C]">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Menunggu Respons
                            </span>
                          )}
                          {isRejected && (
                            <span className="text-[#DC2626]">Ditolak</span>
                          )}
                          {isExpired && (
                            <span className="text-[#D97706]">Waktu Habis</span>
                          )}
                          {isAccepted && (
                            <span className="text-[#15803D]">Diterima</span>
                          )}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626]"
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
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-white px-4 py-2.5 text-sm font-bold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
            >
              {cancelling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Batalkan Pencarian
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
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#15803D]" />
              <h1 className="font-heading text-xl font-bold text-[#1C1917]">
                Penyedia Jasa Ditemukan!
              </h1>
              <p className="text-sm text-[#57534E]">
                Mengarahkan Anda ke ruang In-App Chat bersama{" "}
                <strong>{request.matched_provider?.business_name}</strong>...
              </p>
              <Link
                href={`/chat/${request.id}`}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#166534]"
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
                <h1 className="font-heading text-xl font-extrabold text-[#1C1917]">
                  Sedang tidak ada penyedia jasa saat ini
                </h1>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#57534E]">
                  Semua penyedia jasa terdekat untuk kategori {request.category} sedang penuh, menolak, atau belum merespons dalam batas waktu pencarian.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#C2410C]"
              >
                <RefreshCw className="h-4 w-4" />
                Coba Cari Lagi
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
              <XCircle className="mx-auto h-12 w-12 text-[#78716C]" />
              <div>
                <h1 className="font-heading text-xl font-bold text-[#1C1917]">
                  Pencarian Dibatalkan
                </h1>
                <p className="mt-1 text-sm text-[#57534E]">
                  Anda membatalkan permintaan pencarian penyedia jasa ini.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#EA580C] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#C2410C]"
              >
                Buat Permintaan Baru
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Request Summary Card */}
      <section className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[#78716C]">
          Detail Permintaan Anda
        </h2>
        <div className="mt-2.5 space-y-1.5 text-sm">
          <p className="flex items-center gap-1.5 text-[#1C1917]">
            <MapPin className="h-4 w-4 text-[#EA580C]" />
            <span>{request.customer_district}</span>
          </p>
          <p className="text-[#57534E]">{request.notes}</p>
        </div>
      </section>
    </div>
  );
}
