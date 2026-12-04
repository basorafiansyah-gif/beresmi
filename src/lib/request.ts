import { NextResponse } from "next/server";

export async function parseJsonObject(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function verifySameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host = request.headers.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function rejectCrossOrigin(request: Request): NextResponse | null {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Permintaan lintas-origin ditolak." },
      { status: 403 }
    );
  }
  return null;
}

export function logServerError(context: string, error: unknown): void {
  const message =
    error instanceof Error ? error.message : "Unexpected non-Error exception";
  console.error(`[Beresin] ${context}: ${message}`);
}
