"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
      <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
            {request.category}
          </span>
          <RequestStatusBadge status={request.status} />
        </div>

        {/* Searching State */}
        {request.status === "searching" && (
          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0F766E]">
                <Radio className="h-6 w-6 animate-pulse" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-heading text-xl font-extrabold text-[#0F172A]">
                  Mencari Penyedia Jasa Terdekat...
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Permintaan Anda dikirim bergiliran ke maksimal 3 penyedia jasa terdekat (60 detik per kandidat).
                </p>
              </div>
            </div>

            {/* Dual Countdown Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Timer Kandidat Saat Ini
                </span>
                <p
                  className={`mt-1.5 font-heading text-3xl font-extrabold tabular-nums ${
                    candidateSecRemaining <= 15
                      ? "text-[#DC2626]"
                      : "text-[#0F766E]"
                  }`}
                >
                  {formatCountdownMMSS(candidateSecRemaining)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {currentAttempt
                    ? `Menghubungi kandidat #${currentAttempt.attempt_order} dari 3`
                    : "Menyiapkan kandidat berikutnya..."}
                </p>
              </div>

              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Batas Total Pencarian (3 Menit)
                </span>
                <p className="mt-1.5 flex items-center gap-2 font-heading text-3xl font-extrabold text-[#0F172A] tabular-nums">
                  <Clock className="h-6 w-6 text-[#64748B]" aria-hidden="true" />
                  {formatCountdownMMSS(totalSecRemaining)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Otomatis dialihkan ke chat begitu diterima
                </p>
              </div>
            </div>

            {/* Candidate Stepper */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Status Penawaran Kandidat
              </h2>
              {[1, 2, 3].map((step) => {
                const attempt = request.attempts?.find(
                  (a) => a.attempt_order === step
                );
                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-sm ${
                      attempt?.status === "pending"
                        ? "border-[#0F766E] bg-[#F0FDFA]"
                        : "border-[#E2E8F0] bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#0F172A]">
                        Kandidat #{step}
                      </span>
                      {attempt ? (
                        <p className="truncate text-xs text-[#475569] tabular-nums">
                          {attempt.provider_business_name} •{" "}
                          {formatDistanceKm(attempt.distance_km)}
                        </p>
                      ) : (
                        <p className="text-xs text-[#64748B]">
                          Menunggu giliran jika kandidat sebelumnya menolak/habis waktu
                        </p>
                      )}
                    </div>

                    <span className="shrink-0 text-xs font-bold">
                      {!attempt && (
                        <span className="text-[#64748B]">Antrean</span>
                      )}
                      {attempt?.status === "pending" && (
                        <span className="inline-flex items-center gap-1 text-[#0F766E]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Menunggu Respons
                        </span>
                      )}
                      {attempt?.status === "rejected" && (
                        <span className="text-[#DC2626]">Ditolak</span>
                      )}
                      {attempt?.status === "expired" && (
                        <span className="text-[#B45309]">Waktu Habis</span>
                      )}
                      {attempt?.status === "accepted" && (
                        <span className="text-[#16A34A]">Diterima</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              data-testid="cancel-search-btn"
              onClick={handleCancel}
              disabled={cancelling}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#FECACA] bg-white px-4 py-2.5 text-sm font-bold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
            >
              {cancelling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Batalkan Pencarian
            </button>
          </div>
        )}

        {/* Accepted Redirecting State */}
        {request.status === "accepted" && (
          <div className="mt-6 space-y-4 py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
            <h1 className="font-heading text-xl font-bold text-[#0F172A]">
              Penyedia Jasa Ditemukan!
            </h1>
            <p className="text-sm text-[#475569]">
              Mengarahkan Anda ke ruang In-App Chat bersama{" "}
              <strong>{request.matched_provider?.business_name}</strong>...
            </p>
            <Link
              href={`/chat/${request.id}`}
              className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white"
            >
              Buka Ruang Chat
            </Link>
          </div>
        )}

        {/* No Provider Available State */}
        {request.status === "no_provider_available" && (
          <div
            data-testid="no-provider-state"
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
                Semua penyedia jasa terdekat untuk kategori {request.category} sedang penuh, menolak, atau belum merespons dalam batas waktu pencarian.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] bg-[#0F766E] px-6 py-3 text-sm font-bold text-white hover:bg-[#115E59]"
            >
              <RefreshCw className="h-4 w-4" />
              Coba Cari Lagi
            </Link>
          </div>
        )}

        {/* Cancelled State */}
        {request.status === "cancelled" && (
          <div className="mt-6 space-y-4 py-4 text-center">
            <XCircle className="mx-auto h-12 w-12 text-[#64748B]" />
            <div>
              <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                Pencarian Dibatalkan
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Anda membatalkan permintaan pencarian penyedia jasa ini.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] bg-[#0F766E] px-6 py-3 text-sm font-bold text-white hover:bg-[#115E59]"
            >
              Buat Permintaan Baru
            </Link>
          </div>
        )}
      </section>

      {/* Request Summary Card */}
      <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
          Detail Permintaan Anda
        </h2>
        <div className="mt-2.5 space-y-1.5 text-sm">
          <p className="flex items-center gap-1.5 text-[#0F172A]">
            <MapPin className="h-4 w-4 text-[#0F766E]" />
            <span>{request.customer_district}</span>
          </p>
          <p className="text-[#475569]">{request.notes}</p>
        </div>
      </section>
    </div>
  );
}
