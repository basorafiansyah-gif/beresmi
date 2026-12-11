import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getProviderById, getProviderByUserId } from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { validateProviderPayload } from "@/lib/validators";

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
    if (user.role !== "provider") {
      return NextResponse.json(
        { error: "Hanya akun penyedia jasa yang dapat mengisi profil ini." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`prov-create:usr:${user.id}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Silakan coba lagi nanti." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const existing = await getProviderByUserId(user.id);
    if (existing) {
      return NextResponse.json(
        { error: "Profil penyedia jasa Anda sudah terdaftar." },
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

    const validation = validateProviderPayload(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const db = await getDb();
    const profileId = `prov-${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const d = validation.data;

    await db.execute(
      `INSERT INTO provider_profiles (
        id, user_id, category, business_name, description, price_estimate,
        city, district, latitude, longitude, is_available, status,
        rating_avg, review_count, updated_at,
        phone, experience_years, service_area_note,
        id_card_photo_url, portfolio_photo_url, rejection_reason,
        submitted_at, reviewed_at, reviewed_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', 0, 0, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, NULL)`,
      [
        profileId,
        user.id,
        d.category,
        d.business_name,
        d.description,
        d.price_estimate,
        d.city,
        d.district,
        d.latitude,
        d.longitude,
        nowIso,
        d.phone,
        d.experience_years,
        d.service_area_note,
        d.id_card_photo_url,
        d.portfolio_photo_url,
        nowIso,
      ]
    );

    const created = await getProviderById(profileId);
    return NextResponse.json({ provider: created }, { status: 201 });
  } catch (error) {
    logServerError("POST /api/providers", error);
    return NextResponse.json(
      { error: "Gagal menyimpan profil penyedia jasa." },
      { status: 500 }
    );
  }
}
