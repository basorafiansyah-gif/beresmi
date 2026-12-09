"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Send, Star } from "lucide-react";
import { StarDisplay, StarPicker } from "./StarRating";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";

const RATING_LABELS: Record<number, string> = {
  1: "1: Kurang Memuaskan",
  2: "2: Perlu Perbaikan",
  3: "3: Cukup Baik",
  4: "4: Memuaskan",
  5: "5: Sangat Memuaskan",
};

interface ReviewSummary {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface ChatReviewSectionProps {
  requestId: string;
  isCustomer: boolean;
  review: ReviewSummary | null;
  onReviewSubmitted: (review: ReviewSummary) => void;
}

export function ChatReviewSection({
  requestId,
  isCustomer,
  review,
  onReviewSubmitted,
}: ChatReviewSectionProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) {
      setReviewError("Tuliskan komentar singkat pengalaman Anda.");
      return;
    }

    setSubmittingReview(true);
    setReviewError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: requestId,
          rating,
          comment: trimmed,
        }),
      });
      const data = (await res.json()) as {
        review?: ReviewSummary;
        error?: string;
      };
      if (!res.ok || !data.review) {
        setReviewError(data.error ?? "Gagal menyimpan ulasan.");
        return;
      }
      onReviewSubmitted(data.review);
    } catch {
      setReviewError("Koneksi gagal saat mengirim ulasan.");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
      <AnimatePresence mode="wait" initial={false}>
        {review ? (
          <motion.div
            key="review-submitted"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#0F172A]">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                Ulasan Layanan Selesai
              </h2>
              <StarDisplay rating={review.rating} size="md" />
            </div>
            <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0F172A]">
              {review.comment}
            </p>
          </motion.div>
        ) : isCustomer ? (
          <motion.form
            key="review-form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            onSubmit={handleSubmitReview}
            className="space-y-3"
          >
          <div>
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Layanan Selesai: Beri Rating & Ulasan
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Penilaian Anda membantu warga Makassar, Maros & Gowa memilih teknisi terbaik.
            </p>
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Rating (1–5 Bintang)
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <StarPicker
                value={rating}
                onChange={setRating}
                disabled={submittingReview}
              />
              <span className="text-xs font-semibold text-[#047857] tabular-nums">
                {RATING_LABELS[rating]}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="chat-review-comment"
                className="text-xs font-semibold text-[#475569]"
              >
                Komentar Ulasan
              </label>
              <span className="text-xs text-[#64748B] tabular-nums">
                {comment.length}/500
              </span>
            </div>
            <textarea
              id="chat-review-comment"
              rows={2}
              maxLength={500}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Bagaimana ketepatan waktu, hasil kerja, dan biayanya?"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
            />
          </div>

          {reviewError && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
            >
              {reviewError}
            </div>
          )}

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            transition={SPRING_TACTILE}
            disabled={submittingReview}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
          >
            {submittingReview ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Kirim Ulasan
          </motion.button>
          </motion.form>
        ) : (
          <motion.p
            key="review-waiting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={STATE_TRANSITION}
            className="text-sm font-medium text-[#475569]"
          >
            Pesanan telah ditandai selesai. Menunggu ulasan dari customer.
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}
