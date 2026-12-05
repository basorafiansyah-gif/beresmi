import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, MAX_PASSWORD_LENGTH } from "@/lib/password";
import {
  buildSessionCookieOptions,
  createSessionToken,
  shouldUseSecureCookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logServerError, parseJsonObject, verifySameOrigin } from "@/lib/request";
import type { PublicUser, UserRole } from "@/lib/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Permintaan lintas-origin ditolak." },
        { status: 403 }
      );
    }

    const ip = getClientIp(request);
    const limit = checkRateLimit(`register:ip:${ip}`, 8, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak pendaftaran dari jaringan ini. Silakan coba beberapa saat lagi.",
        },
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

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const fullName =
      typeof body.full_name === "string" ? body.full_name.trim() : "";
    const role = body.role;

    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }
    if (
      password.trim().length < 8 ||
      password.length < 8 ||
      password.length > MAX_PASSWORD_LENGTH
    ) {
      return NextResponse.json(
        {
          error:
            "Kata sandi harus 8–128 karakter dan tidak boleh hanya spasi.",
        },
        { status: 400 }
      );
    }
    if (fullName.length < 2 || fullName.length > 80) {
      return NextResponse.json(
        { error: "Nama lengkap harus antara 2–80 karakter." },
        { status: 400 }
      );
    }
    if (role !== "customer" && role !== "provider") {
      return NextResponse.json(
        { error: "Peran pendaftaran harus customer atau provider." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db.queryOne<{ id: string }>(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    await db.execute(
      "INSERT INTO users (id, email, password_hash, full_name, role, token_version, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
      [userId, email, passwordHash, fullName, role, createdAt]
    );

    const user: PublicUser = {
      id: userId,
      email,
      full_name: fullName,
      role: role as UserRole,
      created_at: createdAt,
      has_provider_profile: false,
      provider_profile_id: null,
    };

    const token = createSessionToken(user.id, user.role, 1);
    const isHttps = shouldUseSecureCookie(request);
    const response = NextResponse.json(
      {
        user,
        redirectTo: role === "provider" ? "/onboarding/provider" : "/",
      },
      { status: 201 }
    );

    response.cookies.set({
      ...buildSessionCookieOptions(isHttps),
      value: token,
    });

    return response;
  } catch (error) {
    logServerError("POST /api/auth/register", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun." },
      { status: 500 }
    );
  }
}
