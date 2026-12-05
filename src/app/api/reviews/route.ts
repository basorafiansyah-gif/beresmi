import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Permintaan lintas-origin ditolak." },
        { status: 403 }
      );
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const limit = checkRateLimit(`review:usr:${user.id}`, 15, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pengiriman ulasan. Coba beberapa saat lagi." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const requestId =
      typeof body.request_id === "string" ? body.request_id.trim() : "";
    const rating =
      typeof body.rating === "number" ? body.rating : Number(body.rating);
    const comment =
      typeof body.comment === "string" ? body.comment.trim() : "";

    if (!requestId) {
      return NextResponse.json(
        { error: "ID pesanan tidak valid." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating harus berupa angka bulat 1 sampai 5 bintang." },
        { status: 400 }
      );
    }
    if (comment.length === 0 || comment.length > 500) {
      return NextResponse.json(
        { error: "Komentar ulasan wajib diisi (maksimal 500 karakter)." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const outcome = await db.withTransaction(async (tx) => {
      const reqRow = await tx.queryOne<{
        id: string;
        customer_id: string;
        matched_provider_id: string | null;
        status: string;
      }>(
        "SELECT id, customer_id, matched_provider_id, status FROM service_requests WHERE id = ?",
        [requestId]
      );

      if (!reqRow) {
        return { error: "Pesanan tidak ditemukan.", status: 404 as const };
      }

      if (String(reqRow.customer_id) !== user.id) {
        return {
          error: "Hanya customer pemesan yang dapat memberi ulasan.",
          status: 403 as const,
        };
      }

      if (reqRow.status !== "completed" || !reqRow.matched_provider_id) {
        return {
          error: "Ulasan hanya dapat dikirim setelah layanan selesai.",
          status: 409 as const,
        };
      }

      const existingReview = await tx.queryOne<{ id: string }>(
        "SELECT id FROM reviews WHERE request_id = ?",
        [requestId]
      );
      if (existingReview) {
        return {
          error: "Ulasan sudah pernah dikirim untuk pesanan ini.",
          status: 409 as const,
        };
      }

      const reviewId = `rev-${crypto.randomUUID()}`;
      const createdAt = new Date().toISOString();
      const providerId = String(reqRow.matched_provider_id);

      await tx.execute(
        "INSERT INTO reviews (id, request_id, customer_id, provider_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [reviewId, requestId, user.id, providerId, rating, comment, createdAt]
      );

      const agg = await tx.queryOne<{
        rating_avg: number | string | null;
        review_count: number | string;
      }>(
        "SELECT AVG(rating) AS rating_avg, COUNT(*) AS review_count FROM reviews WHERE provider_id = ?",
        [providerId]
      );

      const ratingAvg = Number(Number(agg?.rating_avg ?? 0).toFixed(1));
      const reviewCount = Number(agg?.review_count ?? 0);

      await tx.execute(
        "UPDATE provider_profiles SET rating_avg = ?, review_count = ? WHERE id = ?",
        [ratingAvg, reviewCount, providerId]
      );

      return {
        status: 201 as const,
        review: {
          id: reviewId,
          request_id: requestId,
          customer_name: user.full_name,
          provider_id: providerId,
          rating,
          comment,
          created_at: createdAt,
        },
        rating_avg: ratingAvg,
        review_count: reviewCount,
      };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json(
      {
        review: outcome.review,
        rating_avg: outcome.rating_avg,
        review_count: outcome.review_count,
      },
      { status: 201 }
    );
  } catch (error) {
    logServerError("POST /api/reviews", error);
    return NextResponse.json(
      { error: "Gagal menyimpan ulasan." },
      { status: 500 }
    );
  }
}
