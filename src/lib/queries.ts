import { getDb } from "./db";
import type { ServiceCategory } from "./categories";
import type { CityName } from "./locations";
import type {
  ChatMessage,
  DispatchAttempt,
  DispatchAttemptStatus,
  ProviderProfile,
  ProviderStatus,
  PublicProviderPreview,
  ReviewItem,
  ServiceRequestItem,
  ServiceRequestStatus,
  UserRole,
} from "./types";
export {
  listAllProvidersForAdmin,
  listReportsForAdmin,
} from "./queries-admin";

interface ProviderRow {
  id: string;
  user_id: string;
  category: ServiceCategory;
  business_name: string;
  description: string;
  price_estimate: string;
  city: CityName;
  district: string;
  latitude: number;
  longitude: number;
  is_available: number;
  status: ProviderStatus;
  rating_avg: number;
  review_count: number;
  updated_at: string;
  phone?: string;
  experience_years?: number;
  service_area_note?: string;
  id_card_photo_url?: string | null;
  portfolio_photo_url?: string | null;
  rejection_reason?: string | null;
  submitted_at?: string;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
}

function mapProviderRow(row: ProviderRow): ProviderProfile {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category: row.category,
    business_name: String(row.business_name),
    description: String(row.description),
    price_estimate: String(row.price_estimate),
    city: row.city,
    district: String(row.district),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    is_available: Boolean(row.is_available),
    status: row.status,
    rating_avg: Number(row.rating_avg),
    review_count: Number(row.review_count),
    updated_at: String(row.updated_at),
    phone: String(row.phone ?? ""),
    experience_years: Number(row.experience_years ?? 0),
    service_area_note: String(row.service_area_note ?? ""),
    id_card_photo_url: row.id_card_photo_url
      ? String(row.id_card_photo_url)
      : null,
    portfolio_photo_url: row.portfolio_photo_url
      ? String(row.portfolio_photo_url)
      : null,
    rejection_reason: row.rejection_reason
      ? String(row.rejection_reason)
      : null,
    submitted_at: String(row.submitted_at || row.updated_at),
    reviewed_at: row.reviewed_at ? String(row.reviewed_at) : null,
    reviewed_by: row.reviewed_by ? String(row.reviewed_by) : null,
  };
}

export async function getProviderById(
  id: string
): Promise<ProviderProfile | null> {
  const db = await getDb();
  const row = await db.queryOne<ProviderRow>(
    "SELECT * FROM provider_profiles WHERE id = ?",
    [id]
  );
  return row ? mapProviderRow(row) : null;
}

export async function getProviderByUserId(
  userId: string
): Promise<ProviderProfile | null> {
  const db = await getDb();
  const row = await db.queryOne<ProviderRow>(
    "SELECT * FROM provider_profiles WHERE user_id = ?",
    [userId]
  );
  return row ? mapProviderRow(row) : null;
}

export async function getProviderStats(providerId: string): Promise<{
  completed_count: number;
  accepted_count: number;
  active_request_id: string | null;
}> {
  const db = await getDb();
  const counts = await db.queryOne<{
    completed_count: number | string | null;
    accepted_count: number | string | null;
  }>(
    `SELECT
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
      SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted_count
     FROM service_requests
     WHERE matched_provider_id = ?`,
    [providerId]
  );

  const active = await db.queryOne<{ id: string }>(
    "SELECT id FROM service_requests WHERE matched_provider_id = ? AND status = 'accepted' ORDER BY accepted_at DESC LIMIT 1",
    [providerId]
  );

  return {
    completed_count: Number(counts?.completed_count ?? 0),
    accepted_count: Number(counts?.accepted_count ?? 0),
    active_request_id: active ? String(active.id) : null,
  };
}

export async function getServiceRequestDetail(
  requestId: string
): Promise<
  (ServiceRequestItem & { matched_provider_user_id: string | null }) | null
> {
  const db = await getDb();
  const reqRow = await db.queryOne<{
    id: string;
    customer_id: string;
    customer_name: string;
    category: ServiceCategory;
    customer_lat: number;
    customer_lng: number;
    customer_district: string;
    notes: string;
    photo_url: string | null;
    status: ServiceRequestStatus;
    matched_provider_id: string | null;
    matched_provider_user_id: string | null;
    search_expires_at: string;
    created_at: string;
    accepted_at: string | null;
    completed_at: string | null;
    mp_business_name: string | null;
    mp_price_estimate: string | null;
    mp_city: CityName | null;
    mp_district: string | null;
    mp_latitude: number | null;
    mp_longitude: number | null;
    mp_rating_avg: number | null;
    mp_review_count: number | null;
    review_id: string | null;
    review_rating: number | null;
    review_comment: string | null;
    review_created_at: string | null;
  }>(
    `SELECT
      sr.*,
      u.full_name AS customer_name,
      pp.user_id AS matched_provider_user_id,
      pp.business_name AS mp_business_name,
      pp.price_estimate AS mp_price_estimate,
      pp.city AS mp_city,
      pp.district AS mp_district,
      pp.latitude AS mp_latitude,
      pp.longitude AS mp_longitude,
      pp.rating_avg AS mp_rating_avg,
      pp.review_count AS mp_review_count,
      r.id AS review_id,
      r.rating AS review_rating,
      r.comment AS review_comment,
      r.created_at AS review_created_at
    FROM service_requests sr
    JOIN users u ON u.id = sr.customer_id
    LEFT JOIN provider_profiles pp ON pp.id = sr.matched_provider_id
    LEFT JOIN reviews r ON r.request_id = sr.id
    WHERE sr.id = ?`,
    [requestId]
  );

  if (!reqRow) return null;

  const attemptRows = await db.queryAll<{
    id: string;
    request_id: string;
    provider_id: string;
    attempt_order: number;
    distance_km: number;
    status: DispatchAttemptStatus;
    expires_at: string;
    responded_at: string | null;
    provider_business_name: string;
    provider_district: string;
    provider_city: CityName;
    provider_rating_avg: number;
  }>(
    `SELECT
      da.*,
      pp.business_name AS provider_business_name,
      pp.district AS provider_district,
      pp.city AS provider_city,
      pp.rating_avg AS provider_rating_avg
    FROM dispatch_attempts da
    JOIN provider_profiles pp ON pp.id = da.provider_id
    WHERE da.request_id = ?
    ORDER BY da.attempt_order ASC`,
    [requestId]
  );

  const attempts: DispatchAttempt[] = attemptRows.map((a) => ({
    id: String(a.id),
    request_id: String(a.request_id),
    provider_id: String(a.provider_id),
    attempt_order: Number(a.attempt_order) as 1 | 2 | 3,
    distance_km: Number(a.distance_km),
    status: a.status,
    expires_at: String(a.expires_at),
    responded_at: a.responded_at ? String(a.responded_at) : null,
    provider_business_name: String(a.provider_business_name),
    provider_district: String(a.provider_district),
    provider_city: a.provider_city,
    provider_rating_avg: Number(a.provider_rating_avg),
  }));

  const currentAttempt =
    attempts.find((a) => a.status === "pending") ??
    (attempts.length > 0 ? attempts[attempts.length - 1] : null);

  return {
    id: String(reqRow.id),
    customer_id: String(reqRow.customer_id),
    customer_name: String(reqRow.customer_name),
    category: reqRow.category,
    customer_lat: Number(reqRow.customer_lat),
    customer_lng: Number(reqRow.customer_lng),
    customer_district: String(reqRow.customer_district),
    notes: String(reqRow.notes),
    photo_url: reqRow.photo_url ? String(reqRow.photo_url) : null,
    status: reqRow.status,
    matched_provider_id: reqRow.matched_provider_id
      ? String(reqRow.matched_provider_id)
      : null,
    matched_provider_user_id: reqRow.matched_provider_user_id
      ? String(reqRow.matched_provider_user_id)
      : null,
    search_expires_at: String(reqRow.search_expires_at),
    created_at: String(reqRow.created_at),
    accepted_at: reqRow.accepted_at ? String(reqRow.accepted_at) : null,
    completed_at: reqRow.completed_at ? String(reqRow.completed_at) : null,
    matched_provider:
      reqRow.matched_provider_id && reqRow.mp_business_name
        ? {
            id: String(reqRow.matched_provider_id),
            business_name: String(reqRow.mp_business_name),
            price_estimate: String(reqRow.mp_price_estimate),
            city: reqRow.mp_city as CityName,
            district: String(reqRow.mp_district),
            latitude: Number(reqRow.mp_latitude),
            longitude: Number(reqRow.mp_longitude),
            rating_avg: Number(reqRow.mp_rating_avg),
            review_count: Number(reqRow.mp_review_count),
          }
        : null,
    current_attempt: currentAttempt,
    attempts,
    review: reqRow.review_id
      ? {
          id: String(reqRow.review_id),
          rating: Number(reqRow.review_rating),
          comment: String(reqRow.review_comment || ""),
          created_at: String(reqRow.review_created_at || ""),
        }
      : null,
  };
}

export function toPublicServiceRequest(
  detail: ServiceRequestItem & { matched_provider_user_id: string | null },
  options?: { hideDispatchInternals?: boolean }
): ServiceRequestItem {
  const { matched_provider_user_id: _omit, ...publicRequest } = detail;
  void _omit;
  if (options?.hideDispatchInternals) {
    return {
      ...publicRequest,
      current_attempt: null,
      attempts: undefined,
    };
  }
  return publicRequest;
}

export async function getActiveCustomerRequestId(customerId: string): Promise<{
  id: string;
  status: ServiceRequestStatus;
} | null> {
  const db = await getDb();
  const row = await db.queryOne<{ id: string; status: ServiceRequestStatus }>(
    `SELECT id, status FROM service_requests
     WHERE customer_id = ? AND status IN ('searching', 'accepted')
     ORDER BY created_at DESC LIMIT 1`,
    [customerId]
  );
  return row ? { id: String(row.id), status: row.status } : null;
}

export async function listRequestsForCustomer(
  customerId: string
): Promise<ServiceRequestItem[]> {
  const db = await getDb();
  const rows = await db.queryAll<{
    id: string;
    customer_id: string;
    category: ServiceCategory;
    customer_lat: number;
    customer_lng: number;
    customer_district: string;
    notes: string;
    photo_url: string | null;
    status: ServiceRequestStatus;
    matched_provider_id: string | null;
    search_expires_at: string;
    created_at: string;
    accepted_at: string | null;
    completed_at: string | null;
    mp_business_name: string | null;
    mp_price_estimate: string | null;
    mp_city: CityName | null;
    mp_district: string | null;
    mp_latitude: number | null;
    mp_longitude: number | null;
    mp_rating_avg: number | null;
    mp_review_count: number | null;
    review_id: string | null;
    review_rating: number | null;
    review_comment: string | null;
    review_created_at: string | null;
  }>(
    `SELECT
      sr.*,
      pp.business_name AS mp_business_name,
      pp.price_estimate AS mp_price_estimate,
      pp.city AS mp_city,
      pp.district AS mp_district,
      pp.latitude AS mp_latitude,
      pp.longitude AS mp_longitude,
      pp.rating_avg AS mp_rating_avg,
      pp.review_count AS mp_review_count,
      r.id AS review_id,
      r.rating AS review_rating,
      r.comment AS review_comment,
      r.created_at AS review_created_at
    FROM service_requests sr
    LEFT JOIN provider_profiles pp ON pp.id = sr.matched_provider_id
    LEFT JOIN reviews r ON r.request_id = sr.id
    WHERE sr.customer_id = ?
    ORDER BY sr.created_at DESC`,
    [customerId]
  );

  return rows.map((row) => ({
    id: String(row.id),
    customer_id: String(row.customer_id),
    category: row.category,
    customer_lat: Number(row.customer_lat),
    customer_lng: Number(row.customer_lng),
    customer_district: String(row.customer_district),
    notes: String(row.notes),
    photo_url: row.photo_url ? String(row.photo_url) : null,
    status: row.status,
    matched_provider_id: row.matched_provider_id
      ? String(row.matched_provider_id)
      : null,
    search_expires_at: String(row.search_expires_at),
    created_at: String(row.created_at),
    accepted_at: row.accepted_at ? String(row.accepted_at) : null,
    completed_at: row.completed_at ? String(row.completed_at) : null,
    matched_provider:
      row.matched_provider_id && row.mp_business_name
        ? {
            id: String(row.matched_provider_id),
            business_name: String(row.mp_business_name),
            price_estimate: String(row.mp_price_estimate),
            city: row.mp_city as CityName,
            district: String(row.mp_district),
            latitude: Number(row.mp_latitude),
            longitude: Number(row.mp_longitude),
            rating_avg: Number(row.mp_rating_avg),
            review_count: Number(row.mp_review_count),
          }
        : null,
    review: row.review_id
      ? {
          id: String(row.review_id),
          rating: Number(row.review_rating),
          comment: String(row.review_comment || ""),
          created_at: String(row.review_created_at || ""),
        }
      : null,
  }));
}

export async function listRequestsForProvider(
  providerProfileId: string
): Promise<ServiceRequestItem[]> {
  const db = await getDb();
  const rows = await db.queryAll<{
    id: string;
    customer_id: string;
    customer_name: string;
    category: ServiceCategory;
    customer_lat: number;
    customer_lng: number;
    customer_district: string;
    notes: string;
    photo_url: string | null;
    status: ServiceRequestStatus;
    matched_provider_id: string | null;
    search_expires_at: string;
    created_at: string;
    accepted_at: string | null;
    completed_at: string | null;
    review_id: string | null;
    review_rating: number | null;
    review_comment: string | null;
    review_created_at: string | null;
  }>(
    `SELECT
      sr.*,
      u.full_name AS customer_name,
      r.id AS review_id,
      r.rating AS review_rating,
      r.comment AS review_comment,
      r.created_at AS review_created_at
    FROM service_requests sr
    JOIN users u ON u.id = sr.customer_id
    LEFT JOIN reviews r ON r.request_id = sr.id
    WHERE sr.matched_provider_id = ?
    ORDER BY sr.created_at DESC`,
    [providerProfileId]
  );

  return rows.map((row) => ({
    id: String(row.id),
    customer_id: String(row.customer_id),
    customer_name: String(row.customer_name),
    category: row.category,
    customer_lat: Number(row.customer_lat),
    customer_lng: Number(row.customer_lng),
    customer_district: String(row.customer_district),
    notes: String(row.notes),
    photo_url: row.photo_url ? String(row.photo_url) : null,
    status: row.status,
    matched_provider_id: row.matched_provider_id
      ? String(row.matched_provider_id)
      : null,
    search_expires_at: String(row.search_expires_at),
    created_at: String(row.created_at),
    accepted_at: row.accepted_at ? String(row.accepted_at) : null,
    completed_at: row.completed_at ? String(row.completed_at) : null,
    review: row.review_id
      ? {
          id: String(row.review_id),
          rating: Number(row.review_rating),
          comment: String(row.review_comment || ""),
          created_at: String(row.review_created_at || ""),
        }
      : null,
  }));
}

export async function listMessagesForRequest(
  requestId: string
): Promise<ChatMessage[]> {
  const db = await getDb();
  const rows = await db.queryAll<{
    id: string;
    request_id: string;
    sender_id: string;
    sender_name: string;
    sender_role: UserRole;
    body: string;
    created_at: string;
  }>(
    `SELECT m.id, m.request_id, m.sender_id, u.full_name AS sender_name, u.role AS sender_role, m.body, m.created_at
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.request_id = ?
     ORDER BY m.created_at ASC`,
    [requestId]
  );

  return rows.map((r) => ({
    id: String(r.id),
    request_id: String(r.request_id),
    sender_id: String(r.sender_id),
    sender_name: String(r.sender_name),
    sender_role: r.sender_role,
    body: String(r.body),
    created_at: String(r.created_at),
  }));
}

export async function listProviderReviews(
  providerId: string
): Promise<ReviewItem[]> {
  const db = await getDb();
  const rows = await db.queryAll<ReviewItem>(
    `SELECT
      r.id,
      r.request_id,
      u.full_name AS customer_name,
      r.provider_id,
      r.rating,
      r.comment,
      r.created_at
    FROM reviews r
    JOIN users u ON u.id = r.customer_id
    WHERE r.provider_id = ?
    ORDER BY r.created_at DESC`,
    [providerId]
  );

  return rows.map((r) => ({
    id: String(r.id),
    request_id: String(r.request_id),
    customer_name: String(r.customer_name),
    provider_id: String(r.provider_id),
    rating: Number(r.rating),
    comment: String(r.comment),
    created_at: String(r.created_at),
  }));
}

export async function listPublicActiveProviders(): Promise<
  PublicProviderPreview[]
> {
  const db = await getDb();
  const rows = await db.queryAll<{
    id: string;
    category: ServiceCategory;
    business_name: string;
    description: string;
    price_estimate: string;
    city: CityName;
    district: string;
    latitude: number;
    longitude: number;
    is_available: number;
    rating_avg: number;
    review_count: number;
  }>(
    `SELECT
      id, category, business_name, description, price_estimate,
      city, district, latitude, longitude, is_available,
      rating_avg, review_count
     FROM provider_profiles
     WHERE status = 'active'
     ORDER BY is_available DESC, rating_avg DESC, review_count DESC`
  );

  return rows.map((row) => ({
    id: String(row.id),
    category: row.category,
    business_name: String(row.business_name),
    description: String(row.description),
    price_estimate: String(row.price_estimate),
    city: row.city,
    district: String(row.district),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    is_available: Boolean(row.is_available),
    rating_avg: Number(row.rating_avg),
    review_count: Number(row.review_count),
  }));
}

export async function getCompletedRequestCount(): Promise<number> {
  const db = await getDb();
  const row = await db.queryOne<{ cnt: number | string | null }>(
    "SELECT COUNT(*) AS cnt FROM service_requests WHERE status = 'completed'"
  );
  return Number(row?.cnt ?? 0);
}
