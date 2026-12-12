import { NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  createSessionToken,
  getSessionUser,
  shouldUseSecureCookie,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  hashPassword,
  MAX_PASSWORD_LENGTH,
  verifyPassword,
} from "@/lib/password";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  logServerError,
  parseJsonObject,
  verifySameOrigin,
} from "@/lib/request";
import type { PublicUser } from "@/lib/types";

export async function PATCH(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Permintaan lintas-origin ditolak." },
        { status: 403 }
      );
    }

    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const limit = checkRateLimit(
      `profile:usr:${sessionUser.id}`,
      20,
      15 * 60 * 1000
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak perubahan profil. Tunggu beberapa menit." },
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

    const hasNameUpdate = typeof body.full_name === "string";
    const hasPasswordUpdate =
      typeof body.new_password === "string" && body.new_password.length > 0;

    if (!hasNameUpdate && !hasPasswordUpdate) {
      return NextResponse.json(
        { error: "Tidak ada data profil yang diubah." },
        { status: 400 }
      );
    }

    const db = await getDb();
    let nextFullName = sessionUser.full_name;

    if (hasNameUpdate) {
      const trimmedName = String(body.full_name).trim();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        return NextResponse.json(
          { error: "Nama lengkap harus antara 2–80 karakter." },
          { status: 400 }
        );
      }
      nextFullName = trimmedName;
    }

    let nextTokenVersion: number | null = null;

    if (hasPasswordUpdate) {
      const currentPassword =
        typeof body.current_password === "string" ? body.current_password : "";
      const newPassword = String(body.new_password);

      if (!currentPassword) {
        return NextResponse.json(
          { error: "Kata sandi saat ini wajib diisi." },
          { status: 400 }
        );
      }

      if (
        newPassword.trim().length < 8 ||
        newPassword.length < 8 ||
        newPassword.length > MAX_PASSWORD_LENGTH
      ) {
        return NextResponse.json(
          {
            error:
              "Kata sandi baru harus 8–128 karakter dan tidak boleh hanya spasi.",
          },
          { status: 400 }
        );
      }

      const row = await db.queryOne<{
        password_hash: string;
        token_version: number;
      }>("SELECT password_hash, token_version FROM users WHERE id = ?", [
        sessionUser.id,
      ]);

      if (!row) {
        return NextResponse.json(
          { error: "Akun tidak ditemukan." },
          { status: 404 }
        );
      }

      const validCurrent = await verifyPassword(
        currentPassword,
        row.password_hash
      );
      if (!validCurrent) {
        return NextResponse.json(
          { error: "Kata sandi saat ini tidak sesuai." },
          { status: 401 }
        );
      }

      const newHash = await hashPassword(newPassword);
      nextTokenVersion = Number(row.token_version ?? 1) + 1;

      await db.execute(
        "UPDATE users SET full_name = ?, password_hash = ?, token_version = ? WHERE id = ?",
        [nextFullName, newHash, nextTokenVersion, sessionUser.id]
      );
    } else {
      await db.execute("UPDATE users SET full_name = ? WHERE id = ?", [
        nextFullName,
        sessionUser.id,
      ]);
    }

    const updatedUser: PublicUser = {
      ...sessionUser,
      full_name: nextFullName,
    };

    const response = NextResponse.json({
      user: updatedUser,
      message: hasPasswordUpdate
        ? "Kata sandi dan profil berhasil diperbarui."
        : "Nama profil berhasil diperbarui.",
    });

    if (nextTokenVersion !== null) {
      const token = createSessionToken(
        updatedUser.id,
        updatedUser.role,
        nextTokenVersion
      );
      const isHttps = shouldUseSecureCookie(request);
      response.cookies.set({
        ...buildSessionCookieOptions(isHttps),
        value: token,
      });
    }

    return response;
  } catch (error) {
    logServerError("PATCH /api/auth/profile", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil akun." },
      { status: 500 }
    );
  }
}
