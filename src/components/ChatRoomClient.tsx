"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT_EXPO, SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  ArrowLeft,
  CheckCircle2,
  Flag,
  Loader2,
  MapPin,
  Send,
} from "lucide-react";
import type { ChatMessage, ServiceRequestItem } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { RequestStatusBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";
import { ChatReviewSection } from "./ChatReviewSection";
import DynamicLeafletMap from "./DynamicLeafletMap";
import { ReportModal } from "./ReportModal";

interface ChatRoomClientProps {
  initialRequest: ServiceRequestItem;
  initialMessages: ChatMessage[];
  isCustomer: boolean;
  isReadOnlyAdmin?: boolean;
}

export function ChatRoomClient({
  initialRequest,
  initialMessages,
  isCustomer,
  isReadOnlyAdmin = false,
}: ChatRoomClientProps) {
  const { user } = useAuth();
  const [request, setRequest] = useState<ServiceRequestItem>(initialRequest);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [showFullPhoto, setShowFullPhoto] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevCountRef = useRef<number>(initialMessages.length);

  const quickReplies = isCustomer
    ? [
        "Halo Pak, apakah bisa menuju lokasi sekarang?",
        "Patokan lokasi sudah sesuai titik kecamatan di pesanan.",
        "Boleh info estimasi biaya pengerjaannya?",
      ]
    : [
        "Halo, pesanan saya terima. Mohon info patokan rumah detailnya.",
        "Saya berangkat sekitar 15 menit lagi menuju lokasi.",
        "Baik, peralatan kerja sudah saya siapkan.",
      ];

  const pollChat = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat/${request.id}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        request?: ServiceRequestItem;
        messages?: ChatMessage[];
      };
      if (data.request) {
        setRequest(data.request);
      }
      if (data.messages) {
        setMessages(data.messages);
      }
    } catch {
      // Transient polling error
    }
  }, [request.id]);

  useEffect(() => {
    if (request.status !== "accepted") return;

    const timer = setInterval(() => {
      void pollChat();
    }, 1500);

    return () => clearInterval(timer);
  }, [request.status, pollChat]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/chat/${request.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      const data = (await res.json()) as {
        message?: ChatMessage;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setErrorMsg(data.error ?? "Gagal mengirim pesan.");
        return;
      }
      setMessages((prev) => [...prev, data.message!]);
      setMessageInput("");
    } catch {
      setErrorMsg("Koneksi bermasalah saat mengirim pesan.");
    } finally {
      setSending(false);
    }
  }

  async function handleMarkCompleted() {
    setCompleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/requests/${request.id}/complete`, {
        method: "POST",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menyelesaikan layanan.");
        return;
      }
      setRequest((prev) => ({
        ...prev,
        status: "completed",
        completed_at: new Date().toISOString(),
      }));
      void pollChat();
    } catch {
      setErrorMsg("Koneksi gagal saat menandai layanan selesai.");
    } finally {
      setCompleting(false);
    }
  }

  const matched = request.matched_provider;
  const mapLat = isCustomer
    ? matched?.latitude ?? request.customer_lat
    : request.customer_lat;
  const mapLng = isCustomer
    ? matched?.longitude ?? request.customer_lng
    : request.customer_lng;
  const mapLabel = isCustomer
    ? matched?.business_name ?? "Lokasi Mitra"
    : `${request.customer_name ?? "Customer"} (${request.customer_district})`;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={
            isReadOnlyAdmin
              ? "/admin"
              : isCustomer
                ? "/history"
                : "/provider/dashboard"
          }
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#475569] transition-colors hover:text-[#047857]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isReadOnlyAdmin
            ? "Ke Panel Admin"
            : isCustomer
              ? "Ke Riwayat"
              : "Ke Dashboard Mitra"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#ECFDF5]"
          >
            <MapPin className="h-4 w-4 text-[#047857]" />
            {showMap ? "Tutup Peta" : "Lihat Peta Lokasi"}
          </button>

          {isCustomer && matched && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
            >
              <Flag className="h-4 w-4" />
              Laporkan
            </button>
          )}
        </div>
      </div>

      {/* Order Header Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                {request.category}
              </span>
              <RequestStatusBadge status={request.status} />
            </div>

            {isCustomer && matched ? (
              <>
                <h1 className="mt-2 font-heading text-xl font-extrabold text-[#0F172A]">
                  {matched.business_name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#475569] tabular-nums">
                  <span>
                    Kec. {matched.district}, {matched.city}
                  </span>
                  <span>Estimasi: {matched.price_estimate}</span>
                  <StarDisplay
                    rating={matched.rating_avg}
                    count={matched.review_count}
                  />
                </div>
              </>
            ) : (
              <>
                <h1 className="mt-2 font-heading text-xl font-extrabold text-[#0F172A]">
                  Pesanan dari {request.customer_name ?? "Customer"}
                </h1>
                <p className="mt-1 text-xs text-[#475569]">
                  Lokasi: {request.customer_district}
                </p>
              </>
            )}

            <p className="mt-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569]">
              <strong className="text-[#0F172A]">Kebutuhan:</strong>{" "}
              {request.notes}
            </p>

            {request.photo_url && (
              <div className="mt-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">
                    Foto Kondisi Pesanan
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFullPhoto((prev) => !prev)}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[#D1FAE5] bg-white px-3 py-1 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                  >
                    {showFullPhoto ? "Perkecil Foto" : "Perbesar Foto"}
                  </button>
                </div>
                <div className="mt-2 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={request.photo_url}
                    alt="Foto kondisi pesanan dari customer"
                    className={
                      showFullPhoto
                        ? "max-h-96 w-full object-contain"
                        : "h-28 w-full object-cover sm:w-56"
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {request.status === "accepted" && !isReadOnlyAdmin && (
            <motion.button
              type="button"
              data-testid="mark-completed-btn"
              whileTap={{ scale: 0.97 }}
              transition={SPRING_TACTILE}
              onClick={handleMarkCompleted}
              disabled={completing}
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46] disabled:opacity-60 sm:w-auto"
            >
              {completing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Tandai Selesai
            </motion.button>
          )}
        </div>
      </section>

      {/* Collapsible Mini Leaflet Map */}
      <AnimatePresence initial={false}>
        {showMap && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={STATE_TRANSITION}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-4"
          >
            <p className="mb-2 text-xs font-semibold text-[#475569]">
              {mapLabel} •{" "}
              <span className="tabular-nums">
                {mapLat.toFixed(5)}, {mapLng.toFixed(5)}
              </span>
            </p>
            <DynamicLeafletMap
              mode="view"
              latitude={mapLat}
              longitude={mapLng}
              label={mapLabel}
              heightClass="h-[220px]"
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* Review Form / Submitted Review when completed */}
      {request.status === "completed" && (
        <ChatReviewSection
          requestId={request.id}
          isCustomer={isCustomer}
          review={request.review ?? null}
          onReviewSubmitted={(review) =>
            setRequest((prev) => ({ ...prev, review }))
          }
        />
      )}

      {/* Real-Time Chat Messages Thread */}
      <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-4 py-3">
          <h2 className="font-heading text-sm font-bold text-[#0F172A]">
            In-App Chat Koordinasi
          </h2>
          <p className="text-xs text-[#64748B]">
            {request.status === "accepted"
              ? "Sepakati jam kedatangan, alamat detail, dan estimasi biaya sebelum pengerjaan."
              : "Layanan selesai. Percakapan tersimpan sebagai arsip."}
          </p>
        </div>

        <div
          data-lenis-prevent
          className="h-[min(460px,52dvh)] min-h-[260px] space-y-3 overflow-y-auto bg-[#F8FAFC] p-4"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="max-w-sm text-sm text-[#475569]">
                Belum ada pesan. Mulai koordinasi langsung atau pilih balasan cepat di bawah.
              </p>
              {request.status === "accepted" && !isReadOnlyAdmin && (
                <div className="flex max-w-md flex-wrap items-center justify-center gap-2">
                  {quickReplies.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setMessageInput(chip);
                        inputRef.current?.focus();
                      }}
                      className="min-h-[40px] rounded-full border border-[#D1FAE5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = Boolean(user && msg.sender_id === user.id);
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className={`flex flex-col ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <span className="mb-1 text-xs font-semibold text-[#475569]">
                    {isMine ? "Anda" : msg.sender_name}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? "bg-[#047857] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#0F172A]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    <span
                      className={`mt-1 block text-right text-xs tabular-nums ${
                        isMine ? "text-white/90" : "text-[#64748B]"
                      }`}
                    >
                      {new Date(msg.created_at).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </motion.div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="border-t border-[#FECACA] bg-[#FEE2E2] px-4 py-2 text-xs font-medium text-[#B91C1C]"
          >
            {errorMsg}
          </div>
        )}

        {isReadOnlyAdmin ? (
          <div
            data-testid="admin-readonly-banner"
            className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center text-xs font-medium text-[#64748B]"
          >
            Mode pantau Admin (baca-saja).
          </div>
        ) : request.status === "accepted" ? (
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={messageInput}
              maxLength={1000}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Ketik pesan untuk koordinasi lokasi & jadwal..."
              aria-label="Ketik pesan chat"
              className="min-h-[44px] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
            />
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="submit"
              disabled={sending || !messageInput.trim()}
              aria-label="Kirim pesan"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Kirim</span>
            </motion.button>
          </form>
        ) : (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center text-xs font-medium text-[#64748B]">
            Sesi chat ditutup karena pesanan telah selesai.
          </div>
        )}
      </section>

      {matched && (
        <ReportModal
          providerId={matched.id}
          providerName={matched.business_name}
          open={reportOpen}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
