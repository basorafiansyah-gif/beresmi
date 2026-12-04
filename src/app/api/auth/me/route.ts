import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { logServerError } from "@/lib/request";

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({ user });
  } catch (error) {
    logServerError("GET /api/auth/me", error);
    return NextResponse.json({ user: null });
  }
}
