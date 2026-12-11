import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  getServiceRequestDetail,
  listMessagesForRequest,
  toPublicServiceRequest,
} from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { isAdminRole } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ requestId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const { requestId } = await context.params;
    const detail = await getServiceRequestDetail(requestId);
    if (!detail) {
      return NextResponse.json(
        { error: "Ruang chat pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const isCustomer = detail.customer_id === user.id;
    const isMatchedProvider = Boolean(
      detail.matched_provider_user_id &&
        detail.matched_provider_user_id === user.id
    );
    const isAdmin = isAdminRole(user.role);

    if (!isCustomer && !isMatchedProvider && !isAdmin) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke ruang chat ini." },
        { status: 403 }
      );
    }

    if (detail.status !== "accepted" && detail.status !== "completed") {
      return NextResponse.json(
        {
          error: "Ruang chat hanya tersedia setelah pesanan diterima penyedia jasa.",
          redirect_status: detail.status,
        },
        { status: 409 }
      );
    }

    const messages = await listMessagesForRequest(requestId);

    return NextResponse.json({
      request: toPublicServiceRequest(detail),
      messages,
      is_customer: isCustomer,
      server_now: new Date().toISOString(),
    });
  } catch (error) {
    logServerError("GET /api/chat/[requestId]", error);
    return NextResponse.json(
      { error: "Gagal memuat pesan chat." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ requestId: string }> }
) {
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

    const limit = checkRateLimit(`chat:usr:${user.id}`, 30, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pesan dikirim. Tunggu sebentar." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const { requestId } = await context.params;
    const detail = await getServiceRequestDetail(requestId);
    if (!detail) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const isCustomer = detail.customer_id === user.id;
    const isMatchedProvider = Boolean(
      detail.matched_provider_user_id &&
        detail.matched_provider_user_id === user.id
    );

    if (!isCustomer && !isMatchedProvider) {
      return NextResponse.json(
        { error: "Hanya customer dan penyedia jasa terkait yang dapat mengirim pesan." },
        { status: 403 }
      );
    }

    if (detail.status !== "accepted") {
      return NextResponse.json(
        {
          error:
            detail.status === "completed"
              ? "Pesanan sudah selesai; chat dalam mode baca-saja."
              : "Chat belum aktif untuk status pesanan ini.",
        },
        { status: 409 }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const text = typeof body.body === "string" ? body.body.trim() : "";
    if (text.length === 0 || text.length > 1000) {
      return NextResponse.json(
        { error: "Pesan harus diisi (maksimal 1000 karakter)." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const messageId = `msg-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    await db.execute(
      "INSERT INTO messages (id, request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
      [messageId, requestId, user.id, text, createdAt]
    );

    return NextResponse.json(
      {
        message: {
          id: messageId,
          request_id: requestId,
          sender_id: user.id,
          sender_name: user.full_name,
          sender_role: user.role,
          body: text,
          created_at: createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    logServerError("POST /api/chat/[requestId]", error);
    return NextResponse.json(
      { error: "Gagal mengirim pesan." },
      { status: 500 }
    );
  }
}
