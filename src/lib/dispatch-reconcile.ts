import crypto from "node:crypto";
import type { DbExecutor } from "./db";
import { calculateHaversineKm } from "./geo";

export const ATTEMPT_DURATION_MS = 60_000;
export const SEARCH_DURATION_MS = 180_000;
export const MAX_CANDIDATES = 3;

interface CandidateRow {
  id: string;
  latitude: number;
  longitude: number;
  rating_avg: number;
  review_count: number;
}

interface CandidateMatch {
  provider_id: string;
  distance_km: number;
}

async function findNextEligibleCandidate(
  db: DbExecutor,
  requestId: string,
  category: string,
  customerLat: number,
  customerLng: number,
  nowIso: string
): Promise<CandidateMatch | null> {
  const rows = await db.queryAll<CandidateRow>(
    `SELECT pp.id, pp.latitude, pp.longitude, pp.rating_avg, pp.review_count
     FROM provider_profiles pp
     WHERE pp.status = 'active'
       AND pp.is_available = 1
       AND pp.category = ?
       AND pp.id NOT IN (
         SELECT da.provider_id FROM dispatch_attempts da WHERE da.request_id = ?
       )
       AND NOT EXISTS (
         SELECT 1 FROM service_requests sr
         WHERE sr.matched_provider_id = pp.id AND sr.status = 'accepted'
       )
       AND NOT EXISTS (
         SELECT 1 FROM dispatch_attempts da2
         WHERE da2.provider_id = pp.id
           AND da2.status = 'pending'
           AND da2.expires_at > ?
       )`,
    [category, requestId, nowIso]
  );

  if (rows.length === 0) return null;

  const ranked = rows.map((row) => ({
    provider_id: String(row.id),
    distance_km: Number(
      calculateHaversineKm(
        customerLat,
        customerLng,
        Number(row.latitude),
        Number(row.longitude)
      ).toFixed(2)
    ),
    rating_avg: Number(row.rating_avg),
    review_count: Number(row.review_count),
  }));

  ranked.sort((a, b) => {
    if (a.distance_km !== b.distance_km) {
      return a.distance_km - b.distance_km;
    }
    if (b.rating_avg !== a.rating_avg) {
      return b.rating_avg - a.rating_avg;
    }
    return b.review_count - a.review_count;
  });

  return {
    provider_id: ranked[0].provider_id,
    distance_km: ranked[0].distance_km,
  };
}

export async function dispatchCandidateAttempt(
  db: DbExecutor,
  request: {
    id: string;
    category: string;
    customer_lat: number;
    customer_lng: number;
    search_expires_at: string;
  },
  nextOrder: number,
  nowMs: number
): Promise<boolean> {
  if (nextOrder > MAX_CANDIDATES) {
    return false;
  }
  const searchExpiresMs = Date.parse(request.search_expires_at);
  if (nowMs >= searchExpiresMs) {
    return false;
  }

  const nowIso = new Date(nowMs).toISOString();
  const candidate = await findNextEligibleCandidate(
    db,
    request.id,
    request.category,
    request.customer_lat,
    request.customer_lng,
    nowIso
  );

  if (!candidate) {
    return false;
  }

  const attemptExpiresMs = Math.min(
    nowMs + ATTEMPT_DURATION_MS,
    searchExpiresMs
  );
  const attemptId = `att-${crypto.randomUUID()}`;

  await db.execute(
    `INSERT INTO dispatch_attempts (
      id, request_id, provider_id, attempt_order, distance_km, status, expires_at, responded_at
    ) VALUES (?, ?, ?, ?, ?, 'pending', ?, NULL)`,
    [
      attemptId,
      request.id,
      candidate.provider_id,
      nextOrder,
      candidate.distance_km,
      new Date(attemptExpiresMs).toISOString(),
    ]
  );

  return true;
}

export async function reconcileRequestInsideTx(
  db: DbExecutor,
  requestId: string,
  nowMs: number
): Promise<void> {
  const req = await db.queryOne<{
    id: string;
    category: string;
    customer_lat: number;
    customer_lng: number;
    status: string;
    search_expires_at: string;
  }>(
    `SELECT id, category, customer_lat, customer_lng, status, search_expires_at
     FROM service_requests WHERE id = ?`,
    [requestId]
  );

  if (!req || req.status !== "searching") {
    return;
  }

  const nowIso = new Date(nowMs).toISOString();
  const searchExpiresMs = Date.parse(req.search_expires_at);

  const pending = await db.queryOne<{
    id: string;
    attempt_order: number;
    expires_at: string;
  }>(
    `SELECT id, attempt_order, expires_at
     FROM dispatch_attempts
     WHERE request_id = ? AND status = 'pending'
     ORDER BY attempt_order DESC
     LIMIT 1`,
    [requestId]
  );

  if (nowMs >= searchExpiresMs) {
    if (pending) {
      await db.execute(
        "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE id = ?",
        [nowIso, pending.id]
      );
    }
    await db.execute(
      "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?",
      [requestId]
    );
    return;
  }

  if (pending) {
    const attemptExpiresMs = Date.parse(pending.expires_at);
    if (nowMs < attemptExpiresMs) {
      return;
    }

    await db.execute(
      "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE id = ?",
      [nowIso, pending.id]
    );

    const nextOrder = Number(pending.attempt_order) + 1;
    const dispatched = await dispatchCandidateAttempt(
      db,
      {
        id: String(req.id),
        category: String(req.category),
        customer_lat: Number(req.customer_lat),
        customer_lng: Number(req.customer_lng),
        search_expires_at: String(req.search_expires_at),
      },
      nextOrder,
      nowMs
    );

    if (!dispatched) {
      await db.execute(
        "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?",
        [requestId]
      );
    }
    return;
  }

  const maxRow = await db.queryOne<{ max_order: number | string }>(
    "SELECT COALESCE(MAX(attempt_order), 0) AS max_order FROM dispatch_attempts WHERE request_id = ?",
    [requestId]
  );

  const nextOrder = Number(maxRow?.max_order ?? 0) + 1;
  const dispatched = await dispatchCandidateAttempt(
    db,
    {
      id: String(req.id),
      category: String(req.category),
      customer_lat: Number(req.customer_lat),
      customer_lng: Number(req.customer_lng),
      search_expires_at: String(req.search_expires_at),
    },
    nextOrder,
    nowMs
  );

  if (!dispatched) {
    await db.execute(
      "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?",
      [requestId]
    );
  }
}
