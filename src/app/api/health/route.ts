import { NextResponse } from "next/server";
import { OFFICIAL_CATEGORIES } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { logServerError } from "@/lib/request";

export async function GET() {
  try {
    const db = await getDb();
    await db.queryOne("SELECT 1 AS ok");

    return NextResponse.json({
      ok: true,
      categoriesCount: OFFICIAL_CATEGORIES.length,
    });
  } catch (error) {
    logServerError("GET /api/health", error);
    return NextResponse.json(
      { ok: false, error: "Gagal terhubung ke database" },
      { status: 500 }
    );
  }
}
