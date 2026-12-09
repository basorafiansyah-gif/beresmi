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

export async function reconcileRequest(requestId: string): Promise<void> {
  const db = await getDb();
  const nowMs = Date.now();
  await db.withTransaction(async (tx) => {
    await reconcileRequestInsideTx(tx, requestId, nowMs);
  });
}

export async function reconcileAllSearchingRequests(): Promise<void> {
  const nowMs = Date.now();
  const db = await getDb();
  const nowIso = new Date(nowMs).toISOString();
  const rows = await db.queryAll<{ id: string }>(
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
       )`,
    [nowIso, nowIso]
  );

  if (rows.length === 0) return;

  await db.withTransaction(async (tx) => {
    for (const row of rows) {
      await reconcileRequestInsideTx(tx, String(row.id), nowMs);
    }
  });
}

export async function createAndDispatchRequest(params: {
  customerId: string;
  category: ServiceCategory;
  customerLat: number;
  customerLng: number;
  customerDistrict: string;
  notes: string;
  photoUrl?: string | null;
}): Promise<
  | { ok: true; requestId: string; status: string }
  | { ok: false; status: number; error: string; activeRequestId?: string }
> {
  const db = await getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const searchExpiresIso = new Date(nowMs + SEARCH_DURATION_MS).toISOString();

  return db.withTransaction(async (tx) => {
    const searchingRows = await tx.queryAll<{ id: string }>(
      "SELECT id FROM service_requests WHERE status = 'searching'"
    );
    for (const row of searchingRows) {
      await reconcileRequestInsideTx(tx, String(row.id), nowMs);
    }

    const existingActive = await tx.queryOne<{ id: string; status: string }>(
      `SELECT id, status FROM service_requests
       WHERE customer_id = ? AND status IN ('searching', 'accepted')
       ORDER BY created_at DESC LIMIT 1`,
      [params.customerId]
    );

    if (existingActive) {
      return {
        ok: false as const,
        status: 409,
        error:
          existingActive.status === "searching"
            ? "Anda masih memiliki pencarian penyedia jasa yang sedang berlangsung."
            : "Anda masih memiliki pesanan aktif yang sedang berjalan.",
        activeRequestId: String(existingActive.id),
      };
    }

    const requestId = `req-${crypto.randomUUID()}`;
    await tx.execute(
      `INSERT INTO service_requests (
        id, customer_id, category, customer_lat, customer_lng, customer_district,
        notes, photo_url, status, matched_provider_id, search_expires_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'searching', NULL, ?, ?)`,
      [
        requestId,
        params.customerId,
        params.category,
        params.customerLat,
        params.customerLng,
        params.customerDistrict,
        params.notes,
        params.photoUrl ?? null,
        searchExpiresIso,
        nowIso,
      ]
    );

    const dispatched = await dispatchCandidateAttempt(
      tx,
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
      await tx.execute(
        "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?",
        [requestId]
      );
    }

    return { ok: true as const, requestId, status: finalStatus };
  });
}

export async function acceptDispatchAttempt(
  attemptId: string,
  providerProfileId: string
): Promise<
  { ok: true; requestId: string } | { ok: false; status: number; error: string }
> {
  const db = await getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return db.withTransaction(async (tx) => {
    const attemptMeta = await tx.queryOne<{ request_id: string }>(
      "SELECT request_id FROM dispatch_attempts WHERE id = ?",
      [attemptId]
    );

    if (!attemptMeta) {
      return {
        ok: false as const,
        status: 404,
        error: "Tawaran pesanan tidak ditemukan.",
      };
    }

    await reconcileRequestInsideTx(tx, String(attemptMeta.request_id), nowMs);

    const attempt = await tx.queryOne<{
      id: string;
      request_id: string;
      provider_id: string;
      status: string;
      expires_at: string;
    }>(
      `SELECT id, request_id, provider_id, status, expires_at
       FROM dispatch_attempts WHERE id = ?`,
      [attemptId]
    );

    const req = await tx.queryOne<{
      id: string;
      status: string;
      search_expires_at: string;
    }>(
      `SELECT id, status, search_expires_at
       FROM service_requests WHERE id = ?`,
      [String(attemptMeta.request_id)]
    );

    if (!attempt || !req) {
      return {
        ok: false as const,
        status: 404,
        error: "Pesanan tidak ditemukan.",
      };
    }

    if (String(attempt.provider_id) !== providerProfileId) {
      return {
        ok: false as const,
        status: 403,
        error: "Anda tidak berhak merespons tawaran ini.",
      };
    }

    if (
      attempt.status !== "pending" ||
      nowMs >= Date.parse(String(attempt.expires_at))
    ) {
      return {
        ok: false as const,
        status: 409,
        error:
          "Batas waktu 60 detik telah habis atau tawaran sudah dialihkan.",
      };
    }

    if (
      req.status !== "searching" ||
      nowMs >= Date.parse(String(req.search_expires_at))
    ) {
      return {
        ok: false as const,
        status: 409,
        error: "Permintaan customer sudah tidak aktif.",
      };
    }

    const provider = await tx.queryOne<{
      status: string;
      is_available: number;
    }>("SELECT status, is_available FROM provider_profiles WHERE id = ?", [
      providerProfileId,
    ]);

    if (
      !provider ||
      provider.status !== "active" ||
      Number(provider.is_available) !== 1
    ) {
      return {
        ok: false as const,
        status: 409,
        error:
          "Status akun Anda harus Aktif dan Online untuk menerima pesanan.",
      };
    }

    const activeJob = await tx.queryOne<{ id: string }>(
      "SELECT id FROM service_requests WHERE matched_provider_id = ? AND status = 'accepted' LIMIT 1",
      [providerProfileId]
    );

    if (activeJob) {
      return {
        ok: false as const,
        status: 409,
        error: "Anda sedang menangani pesanan aktif lainnya.",
      };
    }

    await tx.execute(
      "UPDATE dispatch_attempts SET status = 'accepted', responded_at = ? WHERE id = ?",
      [nowIso, attemptId]
    );

    await tx.execute(
      `UPDATE service_requests
       SET status = 'accepted', matched_provider_id = ?, accepted_at = ?
       WHERE id = ?`,
      [providerProfileId, nowIso, String(req.id)]
    );

    return { ok: true as const, requestId: String(req.id) };
  });
}

export async function rejectDispatchAttempt(
  attemptId: string,
  providerProfileId: string
): Promise<
  | { ok: true; requestId: string; nextStatus: string }
  | { ok: false; status: number; error: string }
> {
  const db = await getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return db.withTransaction(async (tx) => {
    const attemptMeta = await tx.queryOne<{ request_id: string }>(
      "SELECT request_id FROM dispatch_attempts WHERE id = ?",
      [attemptId]
    );

    if (!attemptMeta) {
      return {
        ok: false as const,
        status: 404,
        error: "Tawaran pesanan tidak ditemukan.",
      };
    }

    await reconcileRequestInsideTx(tx, String(attemptMeta.request_id), nowMs);

    const attempt = await tx.queryOne<{
      id: string;
      request_id: string;
      provider_id: string;
      attempt_order: number;
      status: string;
    }>(
      `SELECT id, request_id, provider_id, attempt_order, status
       FROM dispatch_attempts WHERE id = ?`,
      [attemptId]
    );

    const req = await tx.queryOne<{
      id: string;
      category: string;
      customer_lat: number;
      customer_lng: number;
      status: string;
      search_expires_at: string;
    }>(
      `SELECT id, category, customer_lat, customer_lng, status, search_expires_at
       FROM service_requests WHERE id = ?`,
      [String(attemptMeta.request_id)]
    );

    if (!attempt || !req) {
      return {
        ok: false as const,
        status: 404,
        error: "Pesanan tidak ditemukan.",
      };
    }

    if (String(attempt.provider_id) !== providerProfileId) {
      return {
        ok: false as const,
        status: 403,
        error: "Anda tidak berhak menolak tawaran ini.",
      };
    }

    if (attempt.status !== "pending") {
      return {
        ok: false as const,
        status: 409,
        error: "Tawaran ini sudah tidak dalam status menunggu.",
      };
    }

    await tx.execute(
      "UPDATE dispatch_attempts SET status = 'rejected', responded_at = ? WHERE id = ?",
      [nowIso, attemptId]
    );

    let nextStatus = req.status;
    if (req.status === "searching") {
      const nextOrder = Number(attempt.attempt_order) + 1;
      const dispatched = await dispatchCandidateAttempt(
        tx,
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
        await tx.execute(
          "UPDATE service_requests SET status = 'no_provider_available' WHERE id = ?",
          [String(req.id)]
        );
      }
    }

    return { ok: true as const, requestId: String(req.id), nextStatus };
  });
}

export async function cancelServiceRequest(
  requestId: string,
  customerId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return db.withTransaction(async (tx) => {
    await reconcileRequestInsideTx(tx, requestId, nowMs);

    const req = await tx.queryOne<{
      id: string;
      customer_id: string;
      status: string;
    }>("SELECT id, customer_id, status FROM service_requests WHERE id = ?", [
      requestId,
    ]);

    if (!req) {
      return {
        ok: false as const,
        status: 404,
        error: "Permintaan tidak ditemukan.",
      };
    }
    if (String(req.customer_id) !== customerId) {
      return {
        ok: false as const,
        status: 403,
        error: "Anda tidak berhak membatalkan permintaan ini.",
      };
    }
    if (req.status !== "searching") {
      return {
        ok: false as const,
        status: 409,
        error: "Hanya pencarian aktif yang dapat dibatalkan.",
      };
    }

    await tx.execute(
      "UPDATE dispatch_attempts SET status = 'expired', responded_at = ? WHERE request_id = ? AND status = 'pending'",
      [nowIso, requestId]
    );
    await tx.execute(
      "UPDATE service_requests SET status = 'cancelled' WHERE id = ?",
      [requestId]
    );

    return { ok: true as const };
  });
}

export async function completeServiceRequest(
  requestId: string,
  actorUserId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  const nowIso = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const req = await tx.queryOne<{
      id: string;
      customer_id: string;
      status: string;
      provider_user_id: string | null;
    }>(
      `SELECT sr.id, sr.customer_id, sr.status, pp.user_id AS provider_user_id
       FROM service_requests sr
       LEFT JOIN provider_profiles pp ON pp.id = sr.matched_provider_id
       WHERE sr.id = ?`,
      [requestId]
    );

    if (!req) {
      return {
        ok: false as const,
        status: 404,
        error: "Pesanan tidak ditemukan.",
      };
    }

    const isParticipant =
      String(req.customer_id) === actorUserId ||
      (req.provider_user_id && String(req.provider_user_id) === actorUserId);

    if (!isParticipant) {
      return {
        ok: false as const,
        status: 403,
        error:
          "Hanya customer atau penyedia jasa terkait yang dapat menyelesaikan layanan.",
      };
    }

    if (req.status !== "accepted") {
      return {
        ok: false as const,
        status: 409,
        error: "Hanya pesanan berstatus aktif/diterima yang dapat diselesaikan.",
      };
    }

    await tx.execute(
      "UPDATE service_requests SET status = 'completed', completed_at = ? WHERE id = ?",
      [nowIso, requestId]
    );

    return { ok: true as const };
  });
}

export async function getActiveOfferForProvider(
  providerProfileId: string
): Promise<{
  offer: IncomingOffer | null;
  activeRequestId: string | null;
}> {
  await reconcileAllSearchingRequests();

  const db = await getDb();
  const nowIso = new Date().toISOString();

  const activeAccepted = await db.queryOne<{ id: string }>(
    "SELECT id FROM service_requests WHERE matched_provider_id = ? AND status = 'accepted' ORDER BY accepted_at DESC LIMIT 1",
    [providerProfileId]
  );

  const row = await db.queryOne<{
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
    photo_url: string | null;
    created_at: string;
  }>(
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
      sr.photo_url,
      sr.created_at
    FROM dispatch_attempts da
    JOIN service_requests sr ON sr.id = da.request_id
    JOIN users u ON u.id = sr.customer_id
    WHERE da.provider_id = ?
      AND da.status = 'pending'
      AND da.expires_at > ?
      AND sr.status = 'searching'
    ORDER BY da.expires_at ASC
    LIMIT 1`,
    [providerProfileId, nowIso]
  );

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
          photo_url: row.photo_url ? String(row.photo_url) : null,
          created_at: String(row.created_at),
        }
      : null,
    activeRequestId: activeAccepted ? String(activeAccepted.id) : null,
  };
}
