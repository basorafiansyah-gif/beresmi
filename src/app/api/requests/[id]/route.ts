import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { reconcileRequest } from "@/lib/dispatch";
import { getServiceRequestDetail, toPublicServiceRequest } from "@/lib/queries";
import { logServerError } from "@/lib/request";
import { isAdminRole } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    let detail = await getServiceRequestDetail(id);
    if (!detail) {
      return NextResponse.json(
        { error: "Permintaan jasa tidak ditemukan." },
        { status: 404 }
      );
    }

    const isAllowed =
      detail.customer_id === user.id ||
      (detail.matched_provider_user_id &&
        detail.matched_provider_user_id === user.id) ||
      isAdminRole(user.role);

    if (!isAllowed) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke pesanan ini." },
        { status: 403 }
      );
    }

    if (detail.status === "searching") {
      await reconcileRequest(id);
      detail = (await getServiceRequestDetail(id)) ?? detail;
    }

    return NextResponse.json({
      request: toPublicServiceRequest(detail, {
        hideDispatchInternals: user.role === "customer",
      }),
      server_now: new Date().toISOString(),
    });
  } catch (error) {
    logServerError("GET /api/requests/[id]", error);
    return NextResponse.json(
      { error: "Gagal memuat status pencarian." },
      { status: 500 }
    );
  }
}
