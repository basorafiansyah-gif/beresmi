import crypto from "node:crypto";
import { getDb } from "./db";
import type { ServiceCategory } from "./categories";
import type { IncomingOffer } from "./types";
import {
  ATTEMPT_DURATION_MS,
  MAX_CANDIDATES,
  SEARCH_DURATION_MS,
  dispatchCandidateAttempt,
  reconcileRequestInsideTx,
} from "./dispatch-reconcile";

export { ATTEMPT_DURATION_MS, MAX_CANDIDATES, SEARCH_DURATION_MS };

export function reconcileRequest(requestId: string): void {
  const db = getDb();
  const nowMs = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    reconcileRequestInsideTx(db, requestId, nowMs);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function reconcileAllSearchingRequests(): void {
  const nowMs = Date.now();
  const db = getDb();
  const nowIso = new Date(nowMs).toISOString();
  const rows = db
    .prepare(
      `SELECT sr.id FROM service_requests sr
       WHERE sr.status = 'searching'
         AND (
           sr.search_expires_at <= ?
           OR NOT EXISTS (
             SELECT 1 FROM dispatch_attempts da
             WHERE da.request_id = sr.id
               AND da.status = 'pending'
               AND da.expires_at > ?
           )
         )`
    )
    .all(nowIso, nowIso) as Array<{ id: string }>;

  if (rows.length === 0) return;

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const row of rows) {
      reconcileRequestInsideTx(db, String(row.id), nowMs);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function createAndDispatchRequest(params: {
  customerId: string;
  category: ServiceCategory;
  customerLat: number;
  customerLng: number;
  customerDistrict: string;
  notes: string;
}):
  | { ok: true; requestId: string; status: string }
  | { ok: false; status: number; error: string; activeRequestId?: string } {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const searchExpiresIso = new Date(nowMs + SEARCH_DURATION_MS).toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    // Reconcile any active searching requests first so expired provider locks are freed
    const searchingRows = db
      .prepare("SELECT id FROM service_requests WHERE status = 'searching'")
      .all() as Array<{ id: string }>;
    for (const row of searchingRows) {
      reconcileRequestInsideTx(db, String(row.id), nowMs);
    }

    const existingActive = db
      .prepare(
        `SELECT id, status FROM service_requests
         WHERE customer_id = ? AND status IN ('searching', 'accepted')
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(params.customerId) as { id: string; status: string } | undefined;

    if (existingActive) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error:
          existingActive.status === "searching"
            ? "Anda masih memiliki pencarian penyedia jasa yang sedang berlangsung."
            : "Anda masih memiliki pesanan aktif yang sedang berjalan.",
        activeRequestId: String(existingActive.id),
      };
    }

    const requestId = `req-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO service_requests (
        id, customer_id, category, customer_lat, customer_lng, customer_district,
        notes, status, matched_provider_id, search_expires_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'searching', NULL, ?, ?)`
    ).run(
      requestId,
      params.customerId,
      params.category,
      params.customerLat,
      params.customerLng,
      params.customerDistrict,
      params.notes,
      searchExpiresIso,
      nowIso
    );

    const dispatched = dispatchCandidateAttempt(
      db,
      {
        id: requestId,
        category: params.category,
        customer_lat: params.customerLat,
        customer_lng: params.customerLng,
        search_expires_at: searchExpiresIso,
      },
      1,
      nowMs
    );

    let finalStatus = "searching";
    if (!dispatched) {
      finalStatus = "no_provider_available";
      db.prepare(
        "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?"
      ).run(requestId);
    }

    db.exec("COMMIT");
    return { ok: true, requestId, status: finalStatus };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function acceptDispatchAttempt(
  attemptId: string,
  providerProfileId: string
):
  | { ok: true; requestId: string }
  | { ok: false; status: number; error: string } {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const attemptMeta = db
      .prepare("SELECT request_id FROM dispatch_attempts WHERE id = ?")
      .get(attemptId) as { request_id: string } | undefined;

    if (!attemptMeta) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 404,
        error: "Tawaran pesanan tidak ditemukan.",
      };
    }

    // Reconcile timers inside the same exclusive transaction before checking acceptance eligibility
    reconcileRequestInsideTx(db, String(attemptMeta.request_id), nowMs);

    const attempt = db
      .prepare(
        `SELECT id, request_id, provider_id, status, expires_at
         FROM dispatch_attempts WHERE id = ?`
      )
      .get(attemptId) as
      | {
          id: string;
          request_id: string;
          provider_id: string;
          status: string;
          expires_at: string;
        }
      | undefined;

    const req = db
      .prepare(
        `SELECT id, status, search_expires_at
         FROM service_requests WHERE id = ?`
      )
      .get(String(attemptMeta.request_id)) as
      | { id: string; status: string; search_expires_at: string }
      | undefined;

    if (!attempt || !req) {
      db.exec("ROLLBACK");
      return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
    }

    if (String(attempt.provider_id) !== providerProfileId) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 403,
        error: "Anda tidak berhak merespons tawaran ini.",
      };
    }

    if (
      attempt.status !== "pending" ||
      nowMs >= Date.parse(String(attempt.expires_at))
    ) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error:
          "Batas waktu 60 detik telah habis atau tawaran sudah dialihkan.",
      };
    }

    if (
      req.status !== "searching" ||
      nowMs >= Date.parse(String(req.search_expires_at))
    ) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error: "Permintaan customer sudah tidak aktif.",
      };
    }

    const provider = db
      .prepare(
        "SELECT status, is_available FROM provider_profiles WHERE id = ?"
      )
      .get(providerProfileId) as
      | { status: string; is_available: number }
      | undefined;

    if (
      !provider ||
      provider.status !== "active" ||
      Number(provider.is_available) !== 1
    ) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error:
          "Status akun Anda harus Aktif dan Online untuk menerima pesanan.",
      };
    }

    const activeJob = db
      .prepare(
        "SELECT id FROM service_requests WHERE matched_provider_id = ? AND status = 'accepted' LIMIT 1"
      )
      .get(providerProfileId);

    if (activeJob) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error: "Anda sedang menangani pesanan aktif lainnya.",
      };
    }

    db.prepare(
      "UPDATE dispatch_attempts SET status = 'accepted', responded_at = ? WHERE id = ?"
    ).run(nowIso, attemptId);

    db.prepare(
      `UPDATE service_requests
       SET status = 'accepted', matched_provider_id = ?, accepted_at = ?
       WHERE id = ?`
    ).run(providerProfileId, nowIso, String(req.id));

    db.exec("COMMIT");
    return { ok: true, requestId: String(req.id) };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function rejectDispatchAttempt(
  attemptId: string,
  providerProfileId: string
):
  | { ok: true; requestId: string; nextStatus: string }
  | { ok: false; status: number; error: string } {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const attemptMeta = db
      .prepare("SELECT request_id FROM dispatch_attempts WHERE id = ?")
      .get(attemptId) as { request_id: string } | undefined;

    if (!attemptMeta) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 404,
        error: "Tawaran pesanan tidak ditemukan.",
      };
    }

    reconcileRequestInsideTx(db, String(attemptMeta.request_id), nowMs);

    const attempt = db
      .prepare(
        `SELECT id, request_id, provider_id, attempt_order, status
         FROM dispatch_attempts WHERE id = ?`
      )
      .get(attemptId) as
      | {
          id: string;
          request_id: string;
          provider_id: string;
          attempt_order: number;
          status: string;
        }
      | undefined;

    const req = db
      .prepare(
        `SELECT id, category, customer_lat, customer_lng, status, search_expires_at
         FROM service_requests WHERE id = ?`
      )
      .get(String(attemptMeta.request_id)) as
      | {
          id: string;
          category: string;
          customer_lat: number;
          customer_lng: number;
          status: string;
          search_expires_at: string;
        }
      | undefined;

    if (!attempt || !req) {
      db.exec("ROLLBACK");
      return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
    }

    if (String(attempt.provider_id) !== providerProfileId) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 403,
        error: "Anda tidak berhak menolak tawaran ini.",
      };
    }

    if (attempt.status !== "pending") {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error: "Tawaran ini sudah tidak dalam status menunggu.",
      };
    }

    db.prepare(
      "UPDATE dispatch_attempts SET status = 'rejected', responded_at = ? WHERE id = ?"
    ).run(nowIso, attemptId);

    let nextStatus = req.status;
    if (req.status === "searching") {
      const nextOrder = Number(attempt.attempt_order) + 1;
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
        nextStatus = "no_provider_available";
        db.prepare(
          "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?"
        ).run(String(req.id));
      }
    }

    db.exec("COMMIT");
    return { ok: true, requestId: String(req.id), nextStatus };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function cancelServiceRequest(
  requestId: string,
  customerId: string
): { ok: true } | { ok: false; status: number; error: string } {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    reconcileRequestInsideTx(db, requestId, nowMs);

    const req = db
      .prepare("SELECT id, customer_id, status FROM service_requests WHERE id = ?")
      .get(requestId) as
      | { id: string; customer_id: string; status: string }
      | undefined;

    if (!req) {
      db.exec("ROLLBACK");
      return { ok: false, status: 404, error: "Permintaan tidak ditemukan." };
    }
    if (String(req.customer_id) !== customerId) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 403,
        error: "Anda tidak berhak membatalkan permintaan ini.",
      };
    }
    if (req.status !== "searching") {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error: "Hanya pencarian aktif yang dapat dibatalkan.",
      };
    }

    db.prepare(
      "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE request_id = ? AND status = 'pending'"
    ).run(nowIso, requestId);
    db.prepare(
      "UPDATE service_requests SET status = 'cancelled' WHERE id = ?"
    ).run(requestId);

    db.exec("COMMIT");
    return { ok: true };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function completeServiceRequest(
  requestId: string,
  actorUserId: string
): { ok: true } | { ok: false; status: number; error: string } {
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const req = db
      .prepare(
        `SELECT sr.id, sr.customer_id, sr.status, pp.user_id AS provider_user_id
         FROM service_requests sr
         LEFT JOIN provider_profiles pp ON pp.id = sr.matched_provider_id
         WHERE sr.id = ?`
      )
      .get(requestId) as
      | {
          id: string;
          customer_id: string;
          status: string;
          provider_user_id: string | null;
        }
      | undefined;

    if (!req) {
      db.exec("ROLLBACK");
      return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
    }

    const isParticipant =
      String(req.customer_id) === actorUserId ||
      (req.provider_user_id && String(req.provider_user_id) === actorUserId);

    if (!isParticipant) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 403,
        error: "Hanya customer atau penyedia jasa terkait yang dapat menyelesaikan layanan.",
      };
    }

    if (req.status !== "accepted") {
      db.exec("ROLLBACK");
      return {
        ok: false,
        status: 409,
        error: "Hanya pesanan berstatus aktif/diterima yang dapat diselesaikan.",
      };
    }

    db.prepare(
      "UPDATE service_requests SET status = 'completed', completed_at = ? WHERE id = ?"
    ).run(nowIso, requestId);

    db.exec("COMMIT");
    return { ok: true };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getActiveOfferForProvider(providerProfileId: string): {
  offer: IncomingOffer | null;
  activeRequestId: string | null;
} {
  reconcileAllSearchingRequests();

  const db = getDb();
  const nowIso = new Date().toISOString();

  const activeAccepted = db
    .prepare(
      "SELECT id FROM service_requests WHERE matched_provider_id = ? AND status = 'accepted' ORDER BY accepted_at DESC LIMIT 1"
    )
    .get(providerProfileId) as { id: string } | undefined;

  const row = db
    .prepare(
      `SELECT
        da.id AS attempt_id,
        da.request_id,
        da.attempt_order,
        da.distance_km,
        da.expires_at,
        sr.search_expires_at,
        sr.category,
        u.full_name AS customer_name,
        sr.customer_district,
        sr.customer_lat,
        sr.customer_lng,
        sr.notes,
        sr.created_at
      FROM dispatch_attempts da
      JOIN service_requests sr ON sr.id = da.request_id
      JOIN users u ON u.id = sr.customer_id
      WHERE da.provider_id = ?
        AND da.status = 'pending'
        AND da.expires_at > ?
        AND sr.status = 'searching'
      ORDER BY da.expires_at ASC
      LIMIT 1`
    )
    .get(providerProfileId, nowIso) as
    | {
        attempt_id: string;
        request_id: string;
        attempt_order: number;
        distance_km: number;
        expires_at: string;
        search_expires_at: string;
        category: ServiceCategory;
        customer_name: string;
        customer_district: string;
        customer_lat: number;
        customer_lng: number;
        notes: string;
        created_at: string;
      }
    | undefined;

  return {
    offer: row
      ? {
          attempt_id: String(row.attempt_id),
          request_id: String(row.request_id),
          attempt_order: Number(row.attempt_order) as 1 | 2 | 3,
          distance_km: Number(row.distance_km),
          expires_at: String(row.expires_at),
          search_expires_at: String(row.search_expires_at),
          category: row.category,
          customer_name: String(row.customer_name),
          customer_district: String(row.customer_district),
          customer_lat: Number(row.customer_lat),
          customer_lng: Number(row.customer_lng),
          notes: String(row.notes),
          created_at: String(row.created_at),
        }
      : null,
    activeRequestId: activeAccepted ? String(activeAccepted.id) : null,
  };
}
