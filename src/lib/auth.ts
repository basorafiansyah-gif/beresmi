import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { ProviderStatus, PublicUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "beresin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const globalForAuth = globalThis as typeof globalThis & {
  __beresinSessionSecret?: string;
};

function getSessionSecret(): string {
  if (globalForAuth.__beresinSessionSecret) {
    return globalForAuth.__beresinSessionSecret;
  }

  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    globalForAuth.__beresinSessionSecret = envSecret;
    return envSecret;
  }

  if (
    process.env.NODE_ENV === "production" ||
    process.env.REQUIRE_AUTH_SECRET === "true"
  ) {
    throw new Error(
      "AUTH_SECRET wajib disetel (minimal 32 karakter) pada lingkungan production."
    );
  }

  // Persist an instance-specific CSPRNG secret in data/.auth-secret so no static fallback exists in source
  const dataDir =
    process.env.BERESIN_DATA_DIR?.trim() ||
    (process.env.VERCEL === "1"
      ? path.join("/tmp", "beresmi-data")
      : path.join(process.cwd(), "data"));
  if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
  }
  const secretFile = path.join(dataDir, ".auth-secret");
  if (fs.existsSync(/*turbopackIgnore: true*/ secretFile)) {
    const existing = fs
      .readFileSync(/*turbopackIgnore: true*/ secretFile, "utf8")
      .trim();
    if (existing.length >= 64) {
      globalForAuth.__beresinSessionSecret = existing;
      return existing;
    }
  }

  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(/*turbopackIgnore: true*/ secretFile, generated, {
    mode: 0o600,
  });
  globalForAuth.__beresinSessionSecret = generated;
  return generated;
}

interface TokenPayload {
  userId: string;
  role: UserRole;
  tv: number;
  exp: number;
}

export function createSessionToken(
  userId: string,
  role: UserRole,
  tokenVersion = 1
): string {
  const payload: TokenPayload = {
    userId,
    role,
    tv: tokenVersion,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (
      !parsed.userId ||
      !parsed.role ||
      typeof parsed.tv !== "number" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const payload = verifySessionToken(rawToken);
  if (!payload) return null;

  const db = await getDb();
  const row = await db.queryOne<{
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    token_version: number;
    created_at: string;
    provider_profile_id: string | null;
    provider_status: ProviderStatus | null;
  }>(
    `SELECT u.id, u.email, u.full_name, u.role, u.token_version, u.created_at,
            pp.id AS provider_profile_id, pp.status AS provider_status
     FROM users u
     LEFT JOIN provider_profiles pp ON pp.user_id = u.id
     WHERE u.id = ?`,
    [payload.userId]
  );

  if (!row) return null;
  if (Number(row.token_version) !== payload.tv) {
    return null;
  }

  return {
    id: String(row.id),
    email: String(row.email),
    full_name: String(row.full_name),
    role: row.role,
    created_at: String(row.created_at),
    has_provider_profile: Boolean(row.provider_profile_id),
    provider_profile_id: row.provider_profile_id
      ? String(row.provider_profile_id)
      : null,
    provider_status: row.provider_status ?? null,
  };
}

export function shouldUseSecureCookie(request: Request): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;

  if (request.url.startsWith("https://")) return true;
  if (
    (process.env.TRUST_PROXY === "true" || process.env.VERCEL === "1") &&
    request.headers.get("x-forwarded-proto") === "https"
  ) {
    return true;
  }

  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
  return process.env.NODE_ENV === "production" && !isLocal;
}

export function buildSessionCookieOptions(isHttps: boolean) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isHttps,
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}
