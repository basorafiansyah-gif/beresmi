import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { isAdminRole } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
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
    if (!isAdminRole(user.role)) {
      return NextResponse.json(
        { error: "Akses ditolak. Khusus Admin Beresmi." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`admin:usr:${user.id}`, 60, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak aksi moderasi. Tunggu sebentar." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    const body = await parseJsonObject(request);
    if (!body || typeof body.is_resolved !== "boolean") {
      return NextResponse.json(
        { error: "Field 'is_resolved' wajib berupa boolean (true/false)." },
        { status: 400 }
      );
    }

    const isResolved = body.is_resolved;
    const db = await getDb();
    const existing = await db.queryOne<{ id: string }>(
      "SELECT id FROM provider_reports WHERE id = ?",
      [id]
    );
    if (!existing) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    await db.execute(
      "UPDATE provider_reports SET is_resolved = ? WHERE id = ?",
      [isResolved ? 1 : 0, id]
    );

    return NextResponse.json({ id, is_resolved: isResolved });
  } catch (error) {
    logServerError("PATCH /api/admin/reports/[id]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status laporan." },
      { status: 500 }
    );
  }
}
