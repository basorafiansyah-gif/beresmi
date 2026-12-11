import type { ServiceCategory } from "./categories";
import type { CityName } from "./locations";

export type UserRole = "customer" | "provider" | "admin" | "superadmin";
export type ProviderStatus = "pending" | "active" | "rejected" | "suspended";

export function isAdminRole(role?: UserRole | null): boolean {
  return role === "admin" || role === "superadmin";
}
export type ServiceRequestStatus =
  | "searching"
  | "accepted"
  | "completed"
  | "no_provider_available"
  | "cancelled";
export type DispatchAttemptStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "expired";
export type ReportReason =
  | "no_show"
  | "rude_behavior"
  | "price_mismatch"
  | "fake_service"
  | "other";

export interface PublicUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  has_provider_profile?: boolean;
  provider_profile_id?: string | null;
  provider_status?: ProviderStatus | null;
}

export interface ProviderProfile {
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
  is_available: boolean;
  status: ProviderStatus;
  rating_avg: number;
  review_count: number;
  updated_at: string;
  phone: string;
  experience_years: number;
  service_area_note: string;
  id_card_photo_url: string | null;
  portfolio_photo_url: string | null;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

export interface PublicProviderPreview {
  id: string;
  category: ServiceCategory;
  business_name: string;
  description: string;
  price_estimate: string;
  city: CityName;
  district: string;
  latitude: number;
  longitude: number;
  is_available: boolean;
  rating_avg: number;
  review_count: number;
}

export interface DispatchAttempt {
  id: string;
  request_id: string;
  provider_id: string;
  attempt_order: 1 | 2 | 3;
  distance_km: number;
  status: DispatchAttemptStatus;
  expires_at: string;
  responded_at: string | null;
  provider_business_name?: string;
  provider_district?: string;
  provider_city?: CityName;
  provider_rating_avg?: number;
}

export interface ServiceRequestItem {
  id: string;
  customer_id: string;
  customer_name?: string;
  category: ServiceCategory;
  customer_lat: number;
  customer_lng: number;
  customer_district: string;
  notes: string;
  photo_url?: string | null;
  status: ServiceRequestStatus;
  matched_provider_id: string | null;
  search_expires_at: string;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  matched_provider?: {
    id: string;
    business_name: string;
    price_estimate: string;
    city: CityName;
    district: string;
    latitude: number;
    longitude: number;
    rating_avg: number;
    review_count: number;
  } | null;
  current_attempt?: DispatchAttempt | null;
  attempts?: DispatchAttempt[];
  review?: {
    id: string;
    rating: number;
    comment: string;
    created_at: string;
  } | null;
}

export interface IncomingOffer {
  attempt_id: string;
  request_id: string;
  attempt_order: 1 | 2 | 3;
  distance_km: number;
  expires_at: string;
  search_expires_at: string;
  category: ServiceCategory;
  customer_name: string;
  customer_district: string;
  customer_lat: number;
  customer_lng: number;
  notes: string;
  photo_url?: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  request_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  body: string;
  created_at: string;
}

export interface ReviewItem {
  id: string;
  request_id: string;
  customer_name: string;
  provider_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface AdminReportItem {
  id: string;
  provider_id: string;
  reporter_id: string;
  reason: ReportReason;
  notes: string;
  is_resolved: boolean;
  created_at: string;
  provider_business_name: string;
  provider_city: CityName;
  provider_district: string;
  provider_status: ProviderStatus;
  category: ServiceCategory;
  reporter_name: string;
  reporter_email: string;
}

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  no_show: "Penyedia jasa tidak datang / membatalkan sepihak",
  price_mismatch: "Tarif tidak sesuai kesepakatan awal",
  rude_behavior: "Perilaku tidak sopan / tidak profesional",
  fake_service: "Jasa palsu / indikasi penipuan",
  other: "Lainnya",
};
