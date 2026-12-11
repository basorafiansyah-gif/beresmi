import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  listAllProvidersForAdmin,
  listReportsForAdmin,
} from "@/lib/queries";
import { logServerError } from "@/lib/request";
import { isAdminRole } from "@/lib/types";

export async function GET() {
  try {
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

    const [reports, providers] = await Promise.all([
      listReportsForAdmin(),
      listAllProvidersForAdmin(),
    ]);

    return NextResponse.json({ reports, providers });
  } catch (error) {
    logServerError("GET /api/admin/reports", error);
    return NextResponse.json(
      { error: "Gagal memuat data panel superadmin." },
      { status: 500 }
    );
  }
}
