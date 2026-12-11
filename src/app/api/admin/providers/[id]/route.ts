import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { reconcileAllSearchingRequests } from "@/lib/dispatch";
import { getProviderById } from "@/lib/queries";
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
    if (!body) {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const status = body.status;
    if (
      status !== "active" &&
      status !== "suspended" &&
      status !== "rejected"
    ) {
      return NextResponse.json(
        { error: "Status harus 'active', 'rejected', atau 'suspended'." },
        { status: 400 }
      );
    }

    const rejectionReason =
      typeof body.rejection_reason === "string"
        ? body.rejection_reason.trim()
        : "";
    if (status === "rejected" && rejectionReason.length < 5) {
      return NextResponse.json(
        {
          error:
            "Mohon isi alasan penolakan minimal 5 karakter agar pendaftar dapat memperbaikinya.",
        },
        { status: 400 }
      );
    }

    const provider = await getProviderById(id);
    if (!provider) {
      return NextResponse.json(
        { error: "Penyedia jasa tidak ditemukan." },
        { status: 404 }
      );
    }

    const db = await getDb();
    const updatedAt = new Date().toISOString();

    await db.withTransaction(async (tx) => {
      if (status === "suspended") {
        await tx.execute(
          `UPDATE provider_profiles
           SET status = 'suspended', is_available = 0, updated_at = ?, reviewed_at = ?, reviewed_by = ?
           WHERE id = ?`,
          [updatedAt, updatedAt, user.id, id]
        );
        await tx.execute(
          "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE provider_id = ? AND status = 'pending'",
          [updatedAt, id]
        );
      } else if (status === "rejected") {
        await tx.execute(
          `UPDATE provider_profiles
           SET status = 'rejected', is_available = 0, rejection_reason = ?, updated_at = ?, reviewed_at = ?, reviewed_by = ?
           WHERE id = ?`,
          [rejectionReason.slice(0, 500), updatedAt, updatedAt, user.id, id]
        );
      } else {
        // Approving a pending/rejected registration sets them Online & ready; reactivating a suspended provider sets status active
        const autoOnline =
          provider.status === "pending" || provider.status === "rejected"
            ? 1
            : provider.is_available
              ? 1
              : 0;
        await tx.execute(
          `UPDATE provider_profiles
           SET status = 'active', is_available = ?, rejection_reason = NULL, updated_at = ?, reviewed_at = ?, reviewed_by = ?
           WHERE id = ?`,
          [autoOnline, updatedAt, updatedAt, user.id, id]
        );
      }
    });

    if (status === "suspended") {
      await reconcileAllSearchingRequests();
    }

    const updated = await getProviderById(id);
    return NextResponse.json({ provider: updated });
  } catch (error) {
    logServerError("PATCH /api/admin/providers/[id]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status penyedia jasa." },
      { status: 500 }
    );
  }
}
