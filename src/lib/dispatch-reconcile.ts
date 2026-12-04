import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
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

function findNextEligibleCandidate(
  db: DatabaseSync,
  requestId: string,
  category: string,
  customerLat: number,
  customerLng: number,
  nowIso: string
): CandidateMatch | null {
  const rows = db
    .prepare(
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
         )`
    )
    .all(category, requestId, nowIso) as unknown as CandidateRow[];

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

export function dispatchCandidateAttempt(
  db: DatabaseSync,
  request: {
    id: string;
    category: string;
    customer_lat: number;
    customer_lng: number;
    search_expires_at: string;
  },
  nextOrder: number,
  nowMs: number
): boolean {
  if (nextOrder > MAX_CANDIDATES) {
    return false;
  }
  const searchExpiresMs = Date.parse(request.search_expires_at);
  if (nowMs >= searchExpiresMs) {
    return false;
  }

  const nowIso = new Date(nowMs).toISOString();
  const candidate = findNextEligibleCandidate(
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

  db.prepare(
    `INSERT INTO dispatch_attempts (
      id, request_id, provider_id, attempt_order, distance_km, status, expires_at, responded_at
    ) VALUES (?, ?, ?, ?, ?, 'pending', ?, NULL)`
  ).run(
    attemptId,
    request.id,
    candidate.provider_id,
    nextOrder,
    candidate.distance_km,
    new Date(attemptExpiresMs).toISOString()
  );

  return true;
}

export function reconcileRequestInsideTx(
  db: DatabaseSync,
  requestId: string,
  nowMs: number
): void {
  const req = db
    .prepare(
      `SELECT id, category, customer_lat, customer_lng, status, search_expires_at
       FROM service_requests WHERE id = ?`
    )
    .get(requestId) as
    | {
        id: string;
        category: string;
        customer_lat: number;
        customer_lng: number;
        status: string;
        search_expires_at: string;
      }
    | undefined;

  if (!req || req.status !== "searching") {
    return;
  }

  const nowIso = new Date(nowMs).toISOString();
  const searchExpiresMs = Date.parse(req.search_expires_at);

  const pending = db
    .prepare(
      `SELECT id, attempt_order, expires_at
       FROM dispatch_attempts
       WHERE request_id = ? AND status = 'pending'
       ORDER BY attempt_order DESC
       LIMIT 1`
    )
    .get(requestId) as
    | { id: string; attempt_order: number; expires_at: string }
    | undefined;

  if (nowMs >= searchExpiresMs) {
    if (pending) {
      db.prepare(
        "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE id = ?"
      ).run(nowIso, pending.id);
    }
    db.prepare(
      "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?"
    ).run(requestId);
    return;
  }

  if (pending) {
    const attemptExpiresMs = Date.parse(pending.expires_at);
    if (nowMs < attemptExpiresMs) {
      return;
    }

    db.prepare(
      "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE id = ?"
    ).run(nowIso, pending.id);

    const nextOrder = Number(pending.attempt_order) + 1;
    const dispatched = dispatchCandidateAttempt(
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
      db.prepare(
        "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?"
      ).run(requestId);
    }
    return;
  }

  const maxRow = db
    .prepare(
      "SELECT COALESCE(MAX(attempt_order), 0) AS max_order FROM dispatch_attempts WHERE request_id = ?"
    )
    .get(requestId) as { max_order: number } | undefined;

  const nextOrder = Number(maxRow?.max_order ?? 0) + 1;
  const dispatched = dispatchCandidateAttempt(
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
    db.prepare(
      "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?"
    ).run(requestId);
  }
}
