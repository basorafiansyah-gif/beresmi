"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import { REPORT_REASON_LABELS, type ReportReason } from "@/lib/types";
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="report-modal-title"
                className="font-heading text-base font-bold text-[#1C1917]"
              >
                Laporkan Penyedia Jasa
              </h2>
              <p className="text-xs text-[#78716C]">{providerName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog laporan"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#78716C] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? (
          <div className="space-y-4">
            <p className="text-sm text-[#57534E]">
              Silakan masuk terlebih dahulu agar laporan Anda dapat ditindaklanjuti oleh Superadmin Beresmi.
            </p>
            <div className="flex gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                Masuk
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E7E5E4] px-4 py-2 text-sm font-semibold text-[#57534E]"
              >
                Batal
              </button>
            </div>
          </div>
        ) : submitted ? (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle2
              className="mx-auto h-10 w-10 text-[#15803D]"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-heading text-base font-bold text-[#1C1917]">
                Laporan Diterima
              </h3>
              <p className="mt-1 text-sm text-[#57534E]">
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
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C]"
            >
              Selesai
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                {errorMsg}
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-semibold text-[#1C1917]">
                Alasan Pelaporan
              </legend>
              {REASON_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${
                    reason === opt
                      ? "border-[#F97316] bg-[#FFF7ED] font-semibold text-[#C2410C]"
                      : "border-[#E7E5E4] text-[#1C1917] hover:bg-[#FAF8F5]"
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={opt}
                    checked={reason === opt}
                    onChange={() => setReason(opt)}
                    className="h-4 w-4 accent-[#EA580C]"
                  />
                  <span>{REPORT_REASON_LABELS[opt]}</span>
                </label>
              ))}
            </fieldset>

            <div>
              <label
                htmlFor="report-notes"
                className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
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
                className="w-full rounded-xl border border-[#E7E5E4] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#FAF8F5]"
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
      </div>
    </div>
  );
}
