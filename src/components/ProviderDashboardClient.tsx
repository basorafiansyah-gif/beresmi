"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquare,
  Power,
  Star,
} from "lucide-react";
import type { IncomingOffer, ProviderProfile, ReviewItem } from "@/lib/types";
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
        status: "active" | "suspended";
        server_now: string;
      };
      if (data.server_now) {
        setClockOffsetMs(Date.parse(data.server_now) - Date.now());
      }
      setOffer(data.offer);
      setActiveRequestId(data.active_request_id);
      setProvider((prev) => ({
        ...prev,
        is_available: data.is_available,
        status: data.status,
      }));
    } catch {
      // Transient polling error
    }
  }, []);

  useEffect(() => {
    const pollTimer = setInterval(() => {
      void pollOffers();
    }, 1500);

    const tickTimer = setInterval(() => {
      setNowMs(Date.now());
    }, 500);

    return () => {
      clearInterval(pollTimer);
      clearInterval(tickTimer);
    };
  }, [pollOffers]);

  async function toggleAvailability() {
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
          ? "Status Anda kini Online — siap menerima tawaran order masuk."
          : "Status Anda kini Offline — tidak menerima order baru."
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
        setFeedbackMsg("Tawaran ditolak dan otomatis diteruskan ke kandidat lain.");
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1C1917]">
            Dashboard Mitra Beresmi
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Pantau tawaran order real-time, atur status Online/Offline, dan perbarui lokasi layanan Anda.
          </p>
        </div>

        <Link
          href="/history"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FFF7ED]"
        >
          Riwayat Order
        </Link>
      </div>

      {provider.status === "suspended" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-[#DC2626]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="font-heading text-sm font-bold">
              Akun Jasa Sedang Ditangguhkan
            </h2>
            <p className="mt-0.5 text-xs">
              Profil Anda saat ini tidak dapat menerima dispatch pesanan baru berdasarkan hasil moderasi Superadmin.
            </p>
          </div>
        </div>
      )}

      {/* Active Job Banner */}
      {activeRequestId && (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#15803D]/30 bg-[#DCFCE7] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-[#15803D]">
            <MessageSquare className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="font-heading text-sm font-bold text-[#1C1917]">
                Anda sedang menangani pesanan aktif
              </h2>
              <p className="text-xs text-[#15803D]">
                Masuk ke ruang In-App Chat untuk berkoordinasi dengan customer dan menandai selesai.
              </p>
            </div>
          </div>
          <Link
            href={`/chat/${activeRequestId}`}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#166534]"
          >
            Buka Ruang Chat
          </Link>
        </section>
      )}

      {/* Real-Time Incoming Offer Card */}
      <AnimatePresence mode="wait">
        {offer && (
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
            className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#15803D]"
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
            className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-semibold text-[#DC2626]"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Big Online/Offline Toggle & Metrics */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={STATE_TRANSITION}
          className="flex flex-col justify-between rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#78716C]">
                {provider.is_available && (
                  <span className="relative flex h-2.5 w-2.5">
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                      className="absolute inline-flex h-full w-full rounded-full bg-[#15803D]"
                    />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#15803D]" />
                  </span>
                )}
                Status Dispatch
              </span>
              <AvailabilityBadge isAvailable={provider.is_available} />
            </div>
            <p className="mt-2 text-sm text-[#57534E]">
              {provider.is_available
                ? "Tawaran order masuk muncul otomatis di halaman ini dalam 60 detik."
                : "Anda tidak akan menerima lemparan tawaran saat status Offline."}
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={SPRING_TACTILE}
            onClick={toggleAvailability}
            disabled={toggling}
            className={`mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition-colors disabled:opacity-60 ${
              provider.is_available
                ? "bg-[#57534E] hover:bg-[#44403C]"
                : "bg-[#15803D] hover:bg-[#166534]"
            }`}
          >
            {toggling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memperbarui...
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
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ ...STATE_TRANSITION, delay: 0.04 }}
          className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#78716C]">
            <ClipboardCheck className="h-4 w-4 text-[#EA580C]" />
            Order Selesai
          </div>
          <p className="mt-3 font-heading text-3xl font-extrabold text-[#1C1917] tabular-nums">
            {initialStats.completed_count}
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            Kategori aktif: <strong>{provider.category}</strong>
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-3 text-xs">
            <span className="text-[#78716C]">Status Moderasi</span>
            <AccountStatusBadge status={provider.status} />
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ ...STATE_TRANSITION, delay: 0.08 }}
          className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#78716C]">
            <Star className="h-4 w-4 text-[#F59E0B]" />
            Rating & Ulasan Pelanggan
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-heading text-3xl font-extrabold text-[#1C1917] tabular-nums">
              {provider.review_count > 0 ? provider.rating_avg.toFixed(1) : "—"}
            </span>
            <span className="text-sm font-medium text-[#78716C] tabular-nums">
              / 5.0 ({provider.review_count} ulasan)
            </span>
          </div>
          <p className="mt-1 text-xs text-[#57534E]">
            Rating tinggi menjadi tie-breaker prioritas saat jarak sama dekat.
          </p>
        </motion.section>
      </div>

      {/* Edit Profile Form */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={STATE_TRANSITION}
        className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Edit Profil & Lokasi Peta
        </h2>
        <p className="mt-1 mb-5 text-sm text-[#57534E]">
          Perbarui informasi tarif, deskripsi layanan, atau geser pin lokasi OpenStreetMap Anda.
        </p>

        <ProviderForm
          mode="edit"
          initialData={provider}
          onSuccess={(updated) => {
            setProvider(updated);
            setFeedbackMsg("Perubahan profil dan titik lokasi berhasil disimpan.");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </motion.section>

      {/* Reviews Overview */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={STATE_TRANSITION}
        className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Ulasan Pelanggan ({initialReviews.length})
        </h2>
        {initialReviews.length === 0 ? (
          <p className="mt-2 text-sm text-[#78716C]">
            Belum ada ulasan pelanggan untuk profil Anda.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E7E5E4]">
            {initialReviews.map((rev) => (
              <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1C1917]">
                    {rev.customer_name}
                  </span>
                  <div className="flex items-center gap-3">
                    <StarDisplay rating={rev.rating} />
                    <span className="text-xs text-[#78716C] tabular-nums">
                      {new Date(rev.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-sm text-[#57534E]">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
}
