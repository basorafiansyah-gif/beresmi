import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  DUMMY_PASSWORD_HASH,
  MAX_PASSWORD_LENGTH,
  verifyPassword,
} from "@/lib/password";
import {
  buildSessionCookieOptions,
  createSessionToken,
  shouldUseSecureCookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import { isAdminRole, type ProviderStatus, type PublicUser, type UserRole } from "@/lib/types";

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Permintaan lintas-origin ditolak." },
        { status: 403 }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password || password.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi dengan format valid." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 25, 15 * 60 * 1000);
    const emailLimit = checkRateLimit(
      `login:email:${email}`,
      10,
      15 * 60 * 1000
    );
    if (!ipLimit.allowed || !emailLimit.allowed) {
      const retryAfter = Math.max(
        ipLimit.retryAfterSec,
        emailLimit.retryAfterSec
      );
      return NextResponse.json(
        {
          error:
            "Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit lalu coba lagi.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    const db = await getDb();
    const row = await db.queryOne<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      role: UserRole;
      token_version: number;
      created_at: string;
      provider_profile_id: string | null;
      provider_status: ProviderStatus | null;
    }>(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.role, u.token_version, u.created_at,
              pp.id AS provider_profile_id, pp.status AS provider_status
       FROM users u
       LEFT JOIN provider_profiles pp ON pp.user_id = u.id
       WHERE u.email = ?`,
      [email]
    );

    if (!row) {
      // Equalize response timing when account does not exist
      await verifyPassword(password, DUMMY_PASSWORD_HASH);
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(password, row.password_hash);
    if (!validPassword) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const hasProviderProfile = Boolean(row.provider_profile_id);
    const user: PublicUser = {
      id: String(row.id),
      email: String(row.email),
      full_name: String(row.full_name),
      role: row.role,
      created_at: String(row.created_at),
      has_provider_profile: hasProviderProfile,
      provider_profile_id: row.provider_profile_id
        ? String(row.provider_profile_id)
        : null,
      provider_status: row.provider_status ?? null,
    };

    let redirectTo = "/";
    if (isAdminRole(user.role)) {
      redirectTo = "/admin";
    } else if (user.role === "provider") {
      redirectTo = hasProviderProfile
        ? "/provider/dashboard"
        : "/onboarding/provider";
    }

    const token = createSessionToken(
      user.id,
      user.role,
      Number(row.token_version ?? 1)
    );
    const isHttps = shouldUseSecureCookie(request);
    const response = NextResponse.json({ user, redirectTo });

    response.cookies.set({
      ...buildSessionCookieOptions(isHttps),
      value: token,
    });

    return response;
  } catch (error) {
    logServerError("POST /api/auth/login", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat proses masuk." },
      { status: 500 }
    );
  }
}
