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
      await db.execute(
        "UPDATE provider_profiles SET is_available = ?, updated_at = ? WHERE id = ?",
        [body.is_available ? 1 : 0, updatedAt, existing.id]
      );

      const updated = await getProviderById(existing.id);
      return NextResponse.json({ provider: updated });
    }

    const validation = validateProviderPayload(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const d = validation.data;
    const isAvailable =
      typeof body.is_available === "boolean"
        ? body.is_available
        : existing.is_available;

    await db.execute(
      `UPDATE provider_profiles
       SET category = ?, business_name = ?, description = ?, price_estimate = ?,
           city = ?, district = ?, latitude = ?, longitude = ?,
           is_available = ?, updated_at = ?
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
        updatedAt,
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
