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

    const db = getDb();
    db.exec("BEGIN IMMEDIATE");
    try {
      const reqRow = db
        .prepare(
          "SELECT id, customer_id, matched_provider_id, status FROM service_requests WHERE id = ?"
        )
        .get(requestId) as
        | {
            id: string;
            customer_id: string;
            matched_provider_id: string | null;
            status: string;
          }
        | undefined;

      if (!reqRow) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Pesanan tidak ditemukan." },
          { status: 404 }
        );
      }

      if (String(reqRow.customer_id) !== user.id) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Hanya customer pemesan yang dapat memberi ulasan." },
          { status: 403 }
        );
      }

      if (reqRow.status !== "completed" || !reqRow.matched_provider_id) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Ulasan hanya dapat dikirim setelah layanan selesai." },
          { status: 409 }
        );
      }

      const existingReview = db
        .prepare("SELECT id FROM reviews WHERE request_id = ?")
        .get(requestId);
      if (existingReview) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Ulasan sudah pernah dikirim untuk pesanan ini." },
          { status: 409 }
        );
      }

      const reviewId = `rev-${crypto.randomUUID()}`;
      const createdAt = new Date().toISOString();
      const providerId = String(reqRow.matched_provider_id);

      db.prepare(
        "INSERT INTO reviews (id, request_id, customer_id, provider_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(reviewId, requestId, user.id, providerId, rating, comment, createdAt);

      const agg = db
        .prepare(
          "SELECT ROUND(AVG(rating), 1) AS rating_avg, COUNT(*) AS review_count FROM reviews WHERE provider_id = ?"
        )
        .get(providerId) as {
        rating_avg: number | null;
        review_count: number;
      };

      const ratingAvg = Number(agg.rating_avg ?? 0);
      const reviewCount = Number(agg.review_count ?? 0);

      db.prepare(
        "UPDATE provider_profiles SET rating_avg = ?, review_count = ? WHERE id = ?"
      ).run(ratingAvg, reviewCount, providerId);

      db.exec("COMMIT");

      return NextResponse.json(
        {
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
        },
        { status: 201 }
      );
    } catch (innerErr) {
      db.exec("ROLLBACK");
      throw innerErr;
    }
  } catch (error) {
    logServerError("POST /api/reviews", error);
    return NextResponse.json(
      { error: "Gagal menyimpan ulasan." },
      { status: 500 }
    );
  }
}
