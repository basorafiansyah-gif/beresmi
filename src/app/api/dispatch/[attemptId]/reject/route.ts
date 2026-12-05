import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { rejectDispatchAttempt } from "@/lib/dispatch";
import { getProviderByUserId } from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, verifySameOrigin } from "@/lib/request";

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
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
    if (user.role !== "provider") {
      return NextResponse.json(
        { error: "Akses khusus penyedia jasa." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`dispatch:usr:${user.id}`, 30, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const provider = await getProviderByUserId(user.id);
    if (!provider) {
      return NextResponse.json(
        { error: "Profil penyedia jasa belum dilengkapi." },
        { status: 404 }
      );
    }

    const { attemptId } = await context.params;
    const outcome = await rejectDispatchAttempt(attemptId, provider.id);

    if (!outcome.ok) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json({
      ok: true,
      request_id: outcome.requestId,
      next_status: outcome.nextStatus,
    });
  } catch (error) {
    logServerError("POST /api/dispatch/[attemptId]/reject", error);
    return NextResponse.json(
      { error: "Gagal menolak tawaran pesanan." },
      { status: 500 }
    );
  }
}
