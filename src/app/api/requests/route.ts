import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  createAndDispatchRequest,
  reconcileAllSearchingRequests,
} from "@/lib/dispatch";
import {
  getProviderByUserId,
  getServiceRequestDetail,
  listRequestsForCustomer,
  listRequestsForProvider,
  toPublicServiceRequest,
} from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { validateServiceRequestPayload } from "@/lib/validators";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk untuk melihat riwayat pesanan." },
        { status: 401 }
      );
    }

    await reconcileAllSearchingRequests();

    if (user.role === "provider") {
      const provider = await getProviderByUserId(user.id);
      const requests = provider
        ? await listRequestsForProvider(provider.id)
        : [];
      return NextResponse.json({ requests });
    }

    const requests = await listRequestsForCustomer(user.id);
    return NextResponse.json({ requests });
  } catch (error) {
    logServerError("GET /api/requests", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar pesanan." },
      { status: 500 }
    );
  }
}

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
        { error: "Silakan masuk terlebih dahulu untuk mencari penyedia jasa." },
        { status: 401 }
      );
    }
    if (user.role !== "customer") {
      return NextResponse.json(
        { error: "Gunakan akun Customer untuk membuat pesanan jasa." },
        { status: 403 }
      );
    }

    const limit = checkRateLimit(`req:usr:${user.id}`, 20, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba beberapa menit lagi." },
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

    const validation = validateServiceRequestPayload(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const d = validation.data;
    const outcome = await createAndDispatchRequest({
      customerId: user.id,
      category: d.category,
      customerLat: d.customer_lat,
      customerLng: d.customer_lng,
      customerDistrict: d.customer_district,
      notes: d.notes,
      photoUrl: d.photo_url,
    });

    if (!outcome.ok) {
      return NextResponse.json(
        {
          error: outcome.error,
          active_request_id: outcome.activeRequestId ?? null,
        },
        { status: outcome.status }
      );
    }

    const detail = await getServiceRequestDetail(outcome.requestId);
    const publicRequest = detail
      ? toPublicServiceRequest(detail, { hideDispatchInternals: true })
      : null;

    return NextResponse.json(
      {
        request: publicRequest,
        server_now: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    logServerError("POST /api/requests", error);
    return NextResponse.json(
      { error: "Gagal memulai pencarian penyedia jasa." },
      { status: 500 }
    );
  }
}
