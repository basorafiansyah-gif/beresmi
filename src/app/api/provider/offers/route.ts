import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getActiveOfferForProvider } from "@/lib/dispatch";
import { getProviderByUserId } from "@/lib/queries";
import { logServerError } from "@/lib/request";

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
        { error: "Profil belum dilengkapi.", needsOnboarding: true },
        { status: 404 }
      );
    }

    const { offer, activeRequestId } = await getActiveOfferForProvider(provider.id);

    return NextResponse.json({
      offer,
      active_request_id: activeRequestId,
      is_available: provider.is_available,
      status: provider.status,
      rejection_reason: provider.rejection_reason,
      server_now: new Date().toISOString(),
    });
  } catch (error) {
    logServerError("GET /api/provider/offers", error);
    return NextResponse.json(
      { error: "Gagal memuat tawaran pesanan masuk." },
      { status: 500 }
    );
  }
}
