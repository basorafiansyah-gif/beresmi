import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  getProviderById,
  getProviderByUserId,
  getProviderStats,
  listProviderReviews,
} from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { validateProviderPayload } from "@/lib/validators";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }
    if (user.role !== "provider") {
      return NextResponse.json(
        { error: "Akses khusus penyedia jasa." },
        { status: 403 }
      );
    }

    const provider = await getProviderByUserId(user.id);
    if (!provider) {
      return NextResponse.json(
        { error: "Profil penyedia jasa belum dilengkapi.", needsOnboarding: true },
        { status: 404 }
      );
    }

    const [stats, reviews] = await Promise.all([
      getProviderStats(provider.id),
      listProviderReviews(provider.id),
    ]);

    return NextResponse.json({
      provider,
      stats,
      reviews,
    });
  } catch (error) {
    logServerError("GET /api/providers/me", error);
    return NextResponse.json(
      { error: "Gagal memuat dashboard penyedia jasa." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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
        { error: "Akses khusus penyedia jasa." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`prov-edit:usr:${user.id}`, 30, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pembaruan profil. Silakan tunggu sebentar." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const existing = await getProviderByUserId(user.id);
    if (!existing) {
      return NextResponse.json(
        { error: "Lengkapi onboarding penyedia jasa terlebih dahulu." },
        { status: 404 }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const updatedAt = new Date().toISOString();

    if (
      typeof body.is_available === "boolean" &&
      Object.keys(body).length === 1
    ) {
      if (body.is_available && existing.status !== "active") {
        const reasonText =
          existing.status === "pending"
            ? "Pendaftaran Anda masih menunggu persetujuan Admin sebelum bisa Online."
            : existing.status === "rejected"
              ? "Pendaftaran Anda ditolak. Perbaiki data profil dan ajukan ulang untuk verifikasi Admin."
              : "Akun Anda sedang ditangguhkan oleh Admin sehingga tidak dapat diaktifkan Online.";
        return NextResponse.json({ error: reasonText }, { status: 403 });
      }

      await db.execute(
        "UPDATE provider_profiles SET is_available = ?, updated_at = ? WHERE id = ?",
        [body.is_available ? 1 : 0, updatedAt, existing.id]
      );

      const updated = await getProviderById(existing.id);
      return NextResponse.json({ provider: updated });
    }

    const validation = validateProviderPayload({
      ...body,
      id_card_photo_url:
        body.id_card_photo_url !== undefined
          ? body.id_card_photo_url
          : existing.id_card_photo_url,
      portfolio_photo_url:
        body.portfolio_photo_url !== undefined
          ? body.portfolio_photo_url
          : existing.portfolio_photo_url,
      phone: body.phone !== undefined ? body.phone : existing.phone,
      experience_years:
        body.experience_years !== undefined
          ? body.experience_years
          : existing.experience_years,
      service_area_note:
        body.service_area_note !== undefined
          ? body.service_area_note
          : existing.service_area_note,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const d = validation.data;
    const shouldResubmit =
      existing.status === "rejected" && body.resubmit !== false;
    const nextStatus = shouldResubmit ? "pending" : existing.status;
    const isAvailable =
      nextStatus !== "active"
        ? false
        : typeof body.is_available === "boolean"
          ? body.is_available
          : existing.is_available;

    await db.execute(
      `UPDATE provider_profiles
       SET category = ?, business_name = ?, description = ?, price_estimate = ?,
           city = ?, district = ?, latitude = ?, longitude = ?,
           is_available = ?, status = ?, updated_at = ?,
           phone = ?, experience_years = ?, service_area_note = ?,
           id_card_photo_url = ?, portfolio_photo_url = ?,
           rejection_reason = ?, submitted_at = ?
       WHERE id = ?`,
      [
        d.category,
        d.business_name,
        d.description,
        d.price_estimate,
        d.city,
        d.district,
        d.latitude,
        d.longitude,
        isAvailable ? 1 : 0,
        nextStatus,
        updatedAt,
        d.phone,
        d.experience_years,
        d.service_area_note,
        d.id_card_photo_url,
        d.portfolio_photo_url,
        shouldResubmit ? null : existing.rejection_reason,
        shouldResubmit ? updatedAt : existing.submitted_at,
        existing.id,
      ]
    );

    const updated = await getProviderById(existing.id);
    return NextResponse.json({ provider: updated });
  } catch (error) {
    logServerError("PATCH /api/providers/me", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil penyedia jasa." },
      { status: 500 }
    );
  }
}
