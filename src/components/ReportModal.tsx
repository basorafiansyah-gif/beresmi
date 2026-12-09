"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import { REPORT_REASON_LABELS, type ReportReason } from "@/lib/types";
import { STATE_TRANSITION } from "@/lib/motion";
import { useAuth } from "./AuthProvider";

interface ReportModalProps {
  providerId: string;
  providerName: string;
  open: boolean;
  onClose: () => void;
}

const REASON_OPTIONS: ReportReason[] = [
  "no_show",
  "price_mismatch",
  "rude_behavior",
  "fake_service",
  "other",
];

export function ReportModal({
  providerId,
  providerName,
  open,
  onClose,
}: ReportModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState<ReportReason>("no_show");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider_id: providerId,
          reason,
          notes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal mengirim laporan.");
        return;
      }
      setSubmitted(true);
    } catch {
      setErrorMsg("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      data-lenis-prevent
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={STATE_TRANSITION}
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl focus:outline-none"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="report-modal-title"
                className="font-heading text-base font-bold text-[#0F172A]"
              >
                Laporkan Penyedia Jasa
              </h2>
              <p className="text-xs text-[#64748B]">{providerName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog laporan"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? (
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">
              Silakan masuk terlebih dahulu agar laporan Anda dapat ditindaklanjuti oleh Superadmin Beresmi.
            </p>
            <div className="flex gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46]"
              >
                Masuk
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#475569]"
              >
                Batal
              </button>
            </div>
          </div>
        ) : submitted ? (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle2
              className="mx-auto h-10 w-10 text-[#047857]"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Laporan Diterima
              </h3>
              <p className="mt-1 text-sm text-[#475569]">
                Terima kasih, laporan Anda akan segera diperiksa oleh Superadmin Beresmi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setNotes("");
                onClose();
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46]"
            >
              Selesai
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
              >
                {errorMsg}
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-semibold text-[#0F172A]">
                Alasan Pelaporan
              </legend>
              {REASON_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${
                    reason === opt
                      ? "border-[#047857] bg-[#ECFDF5] font-semibold text-[#047857]"
                      : "border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={opt}
                    checked={reason === opt}
                    onChange={() => setReason(opt)}
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>{REPORT_REASON_LABELS[opt]}</span>
                </label>
              ))}
            </fieldset>

            <div>
              <label
                htmlFor="report-notes"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="report-notes"
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jelaskan kendala yang Anda alami..."
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Kirim Laporan
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
