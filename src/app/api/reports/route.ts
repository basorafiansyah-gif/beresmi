import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getProviderById } from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import type { ReportReason } from "@/lib/types";

const VALID_REASONS: ReportReason[] = [
  "no_show",
  "price_mismatch",
  "rude_behavior",
  "fake_service",
  "other",
];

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
        { error: "Silakan masuk terlebih dahulu untuk mengirim laporan." },
        { status: 401 }
      );
    }
    if (user.role !== "customer") {
      return NextResponse.json(
        { error: "Hanya customer yang dapat melaporkan penyedia jasa." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`report:usr:${user.id}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak laporan dikirim. Silakan tunggu sebelum melapor lagi.",
        },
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

    const providerId =
      typeof body.provider_id === "string" ? body.provider_id.trim() : "";
    const reason = (
      typeof body.reason === "string" ? body.reason.trim() : ""
    ) as ReportReason;
    const notes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : "";

    if (!providerId) {
      return NextResponse.json(
        { error: "ID penyedia jasa tidak valid." },
        { status: 400 }
      );
    }
    if (!VALID_REASONS.includes(reason)) {
      return NextResponse.json(
        { error: "Alasan laporan tidak valid." },
        { status: 400 }
      );
    }

    const provider = await getProviderById(providerId);
    if (!provider) {
      return NextResponse.json(
        { error: "Penyedia jasa tidak ditemukan." },
        { status: 404 }
      );
    }

    const db = await getDb();
    const hasOrder = await db.queryOne<{ id: string }>(
      `SELECT id FROM service_requests
       WHERE customer_id = ? AND matched_provider_id = ?
         AND status IN ('accepted', 'completed')
       LIMIT 1`,
      [user.id, provider.id]
    );

    if (!hasOrder) {
      return NextResponse.json(
        {
          error:
            "Anda hanya dapat melaporkan penyedia jasa dari pesanan Anda.",
        },
        { status: 403 }
      );
    }

    const reportId = `rep-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    await db.execute(
      "INSERT INTO provider_reports (id, provider_id, reporter_id, reason, notes, is_resolved, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)",
      [reportId, provider.id, user.id, reason, notes, createdAt]
    );

    return NextResponse.json(
      {
        report: {
          id: reportId,
          provider_id: provider.id,
          reporter_id: user.id,
          reason,
          notes,
          is_resolved: false,
          created_at: createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    logServerError("POST /api/reports", error);
    return NextResponse.json(
      { error: "Gagal mengirim laporan profil." },
      { status: 500 }
    );
  }
}
