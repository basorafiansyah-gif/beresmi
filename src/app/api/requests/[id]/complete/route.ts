import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { completeServiceRequest } from "@/lib/dispatch";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, verifySameOrigin } from "@/lib/request";

export async function POST(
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

    const limit = checkRateLimit(`req-complete:usr:${user.id}`, 20, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    const outcome = await completeServiceRequest(id, user.id);

    if (!outcome.ok) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    logServerError("POST /api/requests/[id]/complete", error);
    return NextResponse.json(
      { error: "Gagal menyelesaikan pesanan." },
      { status: 500 }
    );
  }
}
