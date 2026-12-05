import { NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  getSessionUser,
  shouldUseSecureCookie,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { logServerError, verifySameOrigin } from "@/lib/request";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Permintaan lintas-origin ditolak." },
      { status: 403 }
    );
  }

  try {
    const user = await getSessionUser();
    if (user) {
      const db = await getDb();
      await db.execute(
        "UPDATE users SET token_version = token_version + 1 WHERE id = ?",
        [user.id]
      );
    }
  } catch (error) {
    logServerError("POST /api/auth/logout", error);
  }

  const isHttps = shouldUseSecureCookie(request);
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    ...buildSessionCookieOptions(isHttps),
    value: "",
    maxAge: 0,
  });
  return response;
}
