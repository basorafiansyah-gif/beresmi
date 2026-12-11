import { getDb } from "./db";
import type { ServiceCategory } from "./categories";
import type { CityName } from "./locations";
import type {
  AdminReportItem,
  ProviderProfile,
  ProviderStatus,
  ReportReason,
} from "./types";

interface AdminProviderRow {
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
  owner_email: string;
  owner_name: string;
  completed_count: number;
}

export async function listAllProvidersForAdmin(): Promise<
  (ProviderProfile & {
    owner_email: string;
    owner_name: string;
    completed_count: number;
  })[]
> {
  const db = await getDb();
  const rows = await db.queryAll<AdminProviderRow>(
    `SELECT
      pp.*,
      u.email AS owner_email,
      u.full_name AS owner_name,
      (SELECT COUNT(*) FROM service_requests sr WHERE sr.matched_provider_id = pp.id AND sr.status = 'completed') AS completed_count
    FROM provider_profiles pp
    JOIN users u ON u.id = pp.user_id
    ORDER BY
      CASE pp.status
        WHEN 'pending' THEN 0
        WHEN 'rejected' THEN 1
        WHEN 'suspended' THEN 2
        ELSE 3
      END,
      pp.updated_at DESC`
  );

  return rows.map((row) => ({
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
    owner_email: String(row.owner_email),
    owner_name: String(row.owner_name),
    completed_count: Number(row.completed_count),
  }));
}

export async function listReportsForAdmin(): Promise<AdminReportItem[]> {
  const db = await getDb();
  const rows = await db.queryAll<{
    id: string;
    provider_id: string;
    reporter_id: string;
    reason: ReportReason;
    notes: string;
    is_resolved: number;
    created_at: string;
    provider_business_name: string;
    provider_city: CityName;
    provider_district: string;
    provider_status: ProviderStatus;
    category: ServiceCategory;
    reporter_name: string;
    reporter_email: string;
  }>(
    `SELECT
      pr.id,
      pr.provider_id,
      pr.reporter_id,
      pr.reason,
      pr.notes,
      pr.is_resolved,
      pr.created_at,
      pp.business_name AS provider_business_name,
      pp.city AS provider_city,
      pp.district AS provider_district,
      pp.status AS provider_status,
      pp.category,
      u.full_name AS reporter_name,
      u.email AS reporter_email
    FROM provider_reports pr
    JOIN provider_profiles pp ON pp.id = pr.provider_id
    JOIN users u ON u.id = pr.reporter_id
    ORDER BY pr.is_resolved ASC, pr.created_at DESC`
  );

  return rows.map((row) => ({
    id: String(row.id),
    provider_id: String(row.provider_id),
    reporter_id: String(row.reporter_id),
    reason: row.reason,
    notes: String(row.notes ?? ""),
    is_resolved: Boolean(row.is_resolved),
    created_at: String(row.created_at),
    provider_business_name: String(row.provider_business_name),
    provider_city: row.provider_city,
    provider_district: String(row.provider_district),
    provider_status: row.provider_status,
    category: row.category,
    reporter_name: String(row.reporter_name),
    reporter_email: String(row.reporter_email),
  }));
}
