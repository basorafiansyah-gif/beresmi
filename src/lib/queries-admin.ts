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
  owner_email: string;
  owner_name: string;
  completed_count: number;
}

export function listAllProvidersForAdmin(): (ProviderProfile & {
  owner_email: string;
  owner_name: string;
  completed_count: number;
})[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        pp.*,
        u.email AS owner_email,
        u.full_name AS owner_name,
        (SELECT COUNT(*) FROM service_requests sr WHERE sr.matched_provider_id = pp.id AND sr.status = 'completed') AS completed_count
      FROM provider_profiles pp
      JOIN users u ON u.id = pp.user_id
      ORDER BY pp.updated_at DESC`
    )
    .all() as unknown as AdminProviderRow[];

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
    owner_email: String(row.owner_email),
    owner_name: String(row.owner_name),
    completed_count: Number(row.completed_count),
  }));
}

export function listReportsForAdmin(): AdminReportItem[] {
  const db = getDb();
  const rows = db
    .prepare(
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
    )
    .all() as unknown as Array<{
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
  }>;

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
