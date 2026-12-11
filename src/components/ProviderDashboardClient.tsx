"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Power,
  RefreshCw,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import type {
  IncomingOffer,
  ProviderProfile,
  ProviderStatus,
  ReviewItem,
} from "@/lib/types";
import { AccountStatusBadge, AvailabilityBadge } from "./StatusBadge";
import { IncomingOfferCard } from "./IncomingOfferCard";
import { ProviderForm } from "./ProviderForm";
import { StarDisplay } from "./StarRating";

interface ProviderDashboardClientProps {
  initialProvider: ProviderProfile;
  initialStats: {
    completed_count: number;
    accepted_count: number;
    active_request_id: string | null;
  };
  initialOffer: IncomingOffer | null;
  initialServerNow: string;
  initialReviews: ReviewItem[];
}

export function ProviderDashboardClient({
  initialProvider,
  initialStats,
  initialOffer,
  initialServerNow,
  initialReviews,
}: ProviderDashboardClientProps) {
  const router = useRouter();

  const [provider, setProvider] = useState<ProviderProfile>(initialProvider);
  const [offer, setOffer] = useState<IncomingOffer | null>(initialOffer);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(
    initialStats.active_request_id
  );
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(
    () => Date.parse(initialServerNow) - Date.now()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [toggling, setToggling] = useState(false);
  const [responding, setResponding] = useState<"accept" | "reject" | null>(
    null
  );
  const [showProfileEditor, setShowProfileEditor] = useState(
    initialProvider.status === "rejected"
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pollOffers = useCallback(async () => {
    try {
      const res = await fetch("/api/provider/offers", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        offer: IncomingOffer | null;
        active_request_id: string | null;
        is_available: boolean;
        status: ProviderStatus;
        rejection_reason?: string | null;
        server_now: string;
      };
      if (data.server_now) {
        setClockOffsetMs(Date.parse(data.server_now) - Date.now());
      }
      setOffer(data.offer);
      setActiveRequestId(data.active_request_id);
      setProvider((prev) => {
        if (prev.status === "pending" && data.status === "active") {
          setFeedbackMsg(
            "Selamat! Pendaftaran Anda telah disetujui Admin Beresmi dan akun kini aktif."
          );
        }
        return {
          ...prev,
          is_available: data.is_available,
          status: data.status,
          rejection_reason:
            data.rejection_reason !== undefined
              ? data.rejection_reason
              : prev.rejection_reason,
        };
      });
    } catch {
      // Transient polling error
    }
  }, []);

  useEffect(() => {
    const pollIntervalMs = provider.status === "active" ? 1500 : 4000;
    const pollTimer = setInterval(() => {
      void pollOffers();
    }, pollIntervalMs);

    const tickTimer = setInterval(() => {
      setNowMs(Date.now());
    }, 500);

    return () => {
      clearInterval(pollTimer);
      clearInterval(tickTimer);
    };
  }, [pollOffers, provider.status]);

  async function toggleAvailability() {
    if (provider.status !== "active") return;
    const nextValue = !provider.is_available;
    setToggling(true);
    setErrorMsg(null);
    setFeedbackMsg(null);

    try {
      const res = await fetch("/api/providers/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: nextValue }),
      });
      const data = (await res.json()) as {
        provider?: ProviderProfile;
        error?: string;
      };
      if (!res.ok || !data.provider) {
        setErrorMsg(data.error ?? "Gagal mengubah status ketersediaan.");
        return;
      }
      setProvider(data.provider);
      setFeedbackMsg(
        data.provider.is_available
          ? "Status Anda kini Online, siap menerima tawaran order masuk."
          : "Status Anda kini Offline, tidak menerima order baru."
      );
      void pollOffers();
    } catch {
      setErrorMsg("Koneksi gagal saat mengubah status ketersediaan.");
    } finally {
      setToggling(false);
    }
  }

  async function handleAcceptOffer() {
    if (!offer) return;
    setResponding("accept");
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/dispatch/${offer.attempt_id}/accept`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        request_id?: string;
        error?: string;
      };
      if (!res.ok || !data.request_id) {
        setErrorMsg(data.error ?? "Gagal menerima tawaran.");
        setOffer(null);
        void pollOffers();
        return;
      }
      router.push(`/chat/${data.request_id}`);
      router.refresh();
    } catch {
      setErrorMsg("Koneksi gagal saat menerima pesanan.");
    } finally {
      setResponding(null);
    }
  }

  async function handleRejectOffer() {
    if (!offer) return;
    setResponding("reject");
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/dispatch/${offer.attempt_id}/reject`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menolak tawaran.");
      } else {
        setFeedbackMsg(
          "Tawaran ditolak dan otomatis diteruskan ke kandidat lain."
        );
      }
      setOffer(null);
      void pollOffers();
    } catch {
      setErrorMsg("Koneksi gagal saat menolak pesanan.");
    } finally {
      setResponding(null);
    }
  }

  const offerSecRemaining = offer
    ? (Date.parse(offer.expires_at) - (nowMs + clockOffsetMs)) / 1000
    : 0;

  useEffect(() => {
    if (!offer || offerSecRemaining > 0) return;
    const t = setTimeout(() => {
      void pollOffers();
    }, 0);
    return () => clearTimeout(t);
  }, [offer, offerSecRemaining, pollOffers]);

  const isPending = provider.status === "pending";
  const isRejected = provider.status === "rejected";
  const isSuspended = provider.status === "suspended";
  const isActive = provider.status === "active";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
              Dashboard Mitra Beresmi
            </h1>
            <AccountStatusBadge status={provider.status} />
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            {isPending
              ? "Pendaftaran penyedia jasa Anda sedang dalam antrean verifikasi Admin Beresmi."
              : isRejected
                ? "Pendaftaran Anda memerlukan perbaikan sebelum dapat diaktifkan."
                : "Pantau tawaran order real-time, atur status Online/Offline, dan perbarui profil layanan Anda."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isActive && (
            <button
              type="button"
              onClick={() => void pollOffers()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Cek Status Verifikasi
            </button>
          )}
          <Link
            href="/history"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#ECFDF5]"
          >
            Riwayat Order
          </Link>
        </div>
      </div>

      {/* Pending Verification Tracker */}
      {isPending && (
        <section
          data-testid="provider-pending-banner"
          className="rounded-2xl border border-[#FDE68A] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Pendaftaran Menunggu Persetujuan Admin
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-[#475569]">
                  Terima kasih telah melengkapi profil <strong>{provider.business_name}</strong>. Tim Admin sedang memeriksa data dan lokasi usaha Anda. Halaman ini akan otomatis terbuka begitu pendaftaran disetujui.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
              Dalam Peninjauan
            </span>
          </div>

          <ol className="mt-5 grid gap-3 sm:grid-cols-4">
            {[
              { label: "Akun Dibuat", state: "done" as const },
              { label: "Profil & Peta Dikirim", state: "done" as const },
              { label: "Verifikasi Admin", state: "current" as const },
              { label: "Aktif & Siap Online", state: "upcoming" as const },
            ].map((item, index) => (
              <li
                key={item.label}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold ${
                  item.state === "done"
                    ? "border-[#D1FAE5] bg-[#ECFDF5] text-[#047857]"
                    : item.state === "current"
                      ? "border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                    item.state === "done"
                      ? "bg-[#047857] text-white"
                      : item.state === "current"
                        ? "bg-[#EA580C] text-white"
                        : "border border-[#CBD5E1] bg-white text-[#64748B]"
                  }`}
                >
                  {item.state === "done" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span>{item.label}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
              <ShieldCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              Kategori: {provider.category}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              Kec. {provider.district}, {provider.city}
            </span>
            {provider.phone && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                {provider.phone}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Rejected Registration Banner */}
      {isRejected && (
        <section
          role="alert"
          data-testid="provider-rejected-banner"
          className="rounded-2xl border border-[#FECACA] bg-[#FEE2E2] p-5 text-[#B91C1C]"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-heading text-base font-bold">
                  Pendaftaran Penyedia Jasa Ditolak oleh Admin
                </h2>
                <p className="mt-1 text-sm text-[#7F1D1D]">
                  <strong>Catatan Admin:</strong>{" "}
                  {provider.rejection_reason ||
                    "Mohon lengkapi kembali data profil, estimasi tarif, dan titik lokasi usaha Anda."}
                </p>
                <p className="mt-1.5 text-xs text-[#991B1B]">
                  Perbaiki informasi profil di bawah ini lalu klik{" "}
                  <strong>Simpan Perbaikan & Ajukan Ulang Verifikasi</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProfileEditor(true)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#991B1B]"
            >
              Perbaiki Data Sekarang
            </button>
          </div>
        </section>
      )}

      {/* Suspended Banner */}
      {isSuspended && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-[#B91C1C]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="font-heading text-sm font-bold">
              Akun Jasa Sedang Ditangguhkan
            </h2>
            <p className="mt-0.5 text-xs">
              Profil Anda saat ini tidak dapat menerima dispatch pesanan baru berdasarkan hasil moderasi Admin Beresmi.
            </p>
          </div>
        </div>
      )}

      {/* Active Job Banner */}
      {activeRequestId && (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-[#047857]">
            <MessageSquare className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                Anda sedang menangani pesanan aktif
              </h2>
              <p className="text-xs text-[#065F46]">
                Masuk ke ruang In-App Chat untuk berkoordinasi dengan customer dan menandai selesai.
              </p>
            </div>
          </div>
          <Link
            href={`/chat/${activeRequestId}`}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            Buka Ruang Chat
          </Link>
        </section>
      )}

      {/* Real-Time Incoming Offer Card */}
      <AnimatePresence mode="wait">
        {offer && isActive && (
          <IncomingOfferCard
            key={offer.attempt_id}
            offer={offer}
            offerSecRemaining={offerSecRemaining}
            responding={responding}
            onAccept={handleAcceptOffer}
            onReject={handleRejectOffer}
          />
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {feedbackMsg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            className="flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#047857]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedbackMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {errorMsg && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-semibold text-[#B91C1C]"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Asymmetric Operational Control (2 cols) + Performance Summary (1 col) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                    {provider.category}
                  </span>
                  <AvailabilityBadge isAvailable={provider.is_available} />
                </div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  {provider.business_name}
                </h2>
              </div>

              <span className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                Tarif: {provider.price_estimate}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1 font-medium text-[#0F172A]">
                <MapPin
                  className="h-3.5 w-3.5 text-[#047857]"
                  aria-hidden="true"
                />
                Kec. {provider.district}, {provider.city}
              </span>
              <span>
                {!isActive
                  ? "Tombol Online aktif setelah akun disetujui dan berstatus Aktif."
                  : provider.is_available
                    ? "Tawaran order masuk muncul otomatis di layar ini dengan timer 60 detik."
                    : "Anda tidak akan menerima lemparan tawaran baru saat status Offline."}
              </span>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={isActive ? { scale: 0.985 } : undefined}
            transition={SPRING_TACTILE}
            onClick={toggleAvailability}
            disabled={toggling || !isActive}
            className={`inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition-colors disabled:opacity-50 ${
              !isActive
                ? "bg-[#64748B]"
                : provider.is_available
                  ? "bg-[#475569] hover:bg-[#334155]"
                  : "bg-[#047857] hover:bg-[#065F46]"
            }`}
          >
            {toggling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memperbarui...
              </>
            ) : !isActive ? (
              <>
                <Clock className="h-4 w-4" />
                {isPending
                  ? "Menunggu Persetujuan Admin"
                  : isRejected
                    ? "Perbaiki Data untuk Mengaktifkan"
                    : "Akun Ditangguhkan"}
              </>
            ) : (
              <>
                <Power className="h-4 w-4" />
                {provider.is_available
                  ? "Matikan ke Offline"
                  : "Aktifkan Status Online"}
              </>
            )}
          </motion.button>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                <ClipboardCheck
                  className="h-4 w-4 text-[#047857]"
                  aria-hidden="true"
                />
                Order Selesai
              </div>
              <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#0F172A] tabular-nums">
                {initialStats.completed_count}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                <Star
                  className="h-4 w-4 text-[#F59E0B]"
                  aria-hidden="true"
                />
                Rating Pelanggan
              </div>
              {provider.review_count > 0 ? (
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="font-heading text-2xl font-extrabold text-[#0F172A]">
                    {provider.rating_avg.toFixed(1)}
                  </span>
                  <span className="text-xs font-medium text-[#64748B]">
                    / 5.0 ({provider.review_count} ulasan)
                  </span>
                </div>
              ) : (
                <div className="mt-1.5">
                  <span className="font-heading text-base font-bold text-[#0F172A]">
                    Mitra Baru
                  </span>
                  <p className="text-xs text-[#64748B]">
                    Belum ada ulasan masuk
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
            <span className="font-medium text-[#64748B]">Status Akun</span>
            <AccountStatusBadge status={provider.status} />
          </div>
        </section>
      </div>

      {/* Collapsible Edit Profile & Map Location */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              {isRejected
                ? "Perbaiki Data & Ajukan Ulang Pendaftaran"
                : "Profil Layanan & Titik Lokasi Peta"}
            </h2>
            <p className="text-xs text-[#475569]">
              {provider.business_name} • Kec. {provider.district},{" "}
              {provider.city} •{" "}
              <span className="tabular-nums">
                ({provider.latitude.toFixed(4)}, {provider.longitude.toFixed(4)})
              </span>
            </p>
            <p className="text-xs text-[#64748B]">{provider.description}</p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={SPRING_TACTILE}
            aria-expanded={showProfileEditor}
            onClick={() => setShowProfileEditor((prev) => !prev)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#D1FAE5] hover:bg-[#ECFDF5] hover:text-[#047857]"
          >
            {showProfileEditor ? (
              <>
                Tutup Editor Profil
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                Ubah Profil & Titik Peta
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {showProfileEditor && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={STATE_TRANSITION}
              className="mt-5 border-t border-[#E2E8F0] pt-5"
            >
              <ProviderForm
                mode="edit"
                initialData={provider}
                resubmitOnSave={isRejected}
                onSuccess={(updated) => {
                  setProvider(updated);
                  setShowProfileEditor(false);
                  setFeedbackMsg(
                    isRejected
                      ? "Perbaikan profil dikirim ulang. Pendaftaran Anda kini menunggu verifikasi Admin."
                      : "Perubahan profil dan titik lokasi berhasil disimpan."
                  );
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Reviews Overview */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-[#0F172A]">
          Ulasan Pelanggan ({initialReviews.length})
        </h2>
        {initialReviews.length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">
            Belum ada ulasan pelanggan untuk profil Anda.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E8F0]">
            {initialReviews.map((rev) => (
              <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {rev.customer_name}
                  </span>
                  <div className="flex items-center gap-3">
                    <StarDisplay rating={rev.rating} />
                    <span className="text-xs text-[#64748B] tabular-nums">
                      {new Date(rev.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-sm text-[#475569]">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
