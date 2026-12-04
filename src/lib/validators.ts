import { isOfficialCategory, type ServiceCategory } from "./categories";
import { isValidCoordinate } from "./geo";
import {
  getDistrictsForCity,
  isCityName,
  type CityName,
} from "./locations";

export interface ValidatedProviderPayload {
  category: ServiceCategory;
  business_name: string;
  price_estimate: string;
  description: string;
  city: CityName;
  district: string;
  latitude: number;
  longitude: number;
}

export interface ValidatedRequestPayload {
  category: ServiceCategory;
  customer_lat: number;
  customer_lng: number;
  customer_district: string;
  notes: string;
}

const REGION_BOUNDS = {
  minLat: -6.0,
  maxLat: -4.5,
  minLng: 119.0,
  maxLng: 120.3,
};

function parseStrictNumber(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string" && raw.trim() !== "") return Number(raw);
  return NaN;
}

export function validateProviderPayload(
  input: Record<string, unknown>
):
  | { ok: true; data: ValidatedProviderPayload }
  | { ok: false; error: string } {
  const businessName = String(input.business_name ?? "").trim();
  const category = String(input.category ?? "").trim();
  const priceEstimate = String(input.price_estimate ?? "").trim();
  const description = String(input.description ?? "").trim();
  const city = String(input.city ?? "").trim();
  const district = String(input.district ?? "").trim();
  const latitude = parseStrictNumber(input.latitude);
  const longitude = parseStrictNumber(input.longitude);

  if (businessName.length < 3 || businessName.length > 120) {
    return {
      ok: false,
      error: "Nama usaha/pribadi harus diisi minimal 3 karakter.",
    };
  }

  if (!isOfficialCategory(category)) {
    return {
      ok: false,
      error: "Silakan pilih salah satu dari 6 kategori jasa baku.",
    };
  }

  if (priceEstimate.length < 3 || priceEstimate.length > 100) {
    return {
      ok: false,
      error: "Estimasi tarif wajib diisi (maks. 100 karakter).",
    };
  }

  if (description.length < 10 || description.length > 1000) {
    return {
      ok: false,
      error: "Deskripsi layanan minimal 10 karakter (maks. 1000 karakter).",
    };
  }

  if (!isCityName(city)) {
    return {
      ok: false,
      error: "Kota/Kabupaten harus Makassar, Maros, atau Gowa.",
    };
  }

  const validDistricts = getDistrictsForCity(city);
  const matchedDistrict = validDistricts.find(
    (d) => d.name.toLowerCase() === district.toLowerCase()
  );
  if (!matchedDistrict) {
    return {
      ok: false,
      error: `Kecamatan tidak valid untuk wilayah ${city}.`,
    };
  }

  if (
    !isValidCoordinate(latitude, longitude) ||
    latitude < REGION_BOUNDS.minLat ||
    latitude > REGION_BOUNDS.maxLat ||
    longitude < REGION_BOUNDS.minLng ||
    longitude > REGION_BOUNDS.maxLng
  ) {
    return {
      ok: false,
      error:
        "Titik koordinat peta harus berada di wilayah Makassar, Maros, atau Gowa.",
    };
  }

  return {
    ok: true,
    data: {
      category,
      business_name: businessName,
      price_estimate: priceEstimate,
      description,
      city,
      district: matchedDistrict.name,
      latitude,
      longitude,
    },
  };
}

export function validateServiceRequestPayload(
  input: Record<string, unknown>
):
  | { ok: true; data: ValidatedRequestPayload }
  | { ok: false; error: string } {
  const category = String(input.category ?? "").trim();
  const customerLat = parseStrictNumber(input.customer_lat);
  const customerLng = parseStrictNumber(input.customer_lng);
  const customerDistrict = String(input.customer_district ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 120);
  const notes = String(input.notes ?? "").trim();

  if (!isOfficialCategory(category)) {
    return {
      ok: false,
      error: "Silakan pilih salah satu dari 6 kategori jasa baku.",
    };
  }

  if (
    !isValidCoordinate(customerLat, customerLng) ||
    customerLat < REGION_BOUNDS.minLat ||
    customerLat > REGION_BOUNDS.maxLat ||
    customerLng < REGION_BOUNDS.minLng ||
    customerLng > REGION_BOUNDS.maxLng
  ) {
    return {
      ok: false,
      error:
        "Koordinat lokasi harus berada di wilayah operasional Makassar, Maros, atau Gowa.",
    };
  }

  if (customerDistrict.length < 2) {
    return {
      ok: false,
      error: "Lokasi / kecamatan acuan wajib dipilih.",
    };
  }

  if (notes.length < 5 || notes.length > 500) {
    return {
      ok: false,
      error: "Catatan kebutuhan wajib diisi (5–500 karakter).",
    };
  }

  return {
    ok: true,
    data: {
      category,
      customer_lat: customerLat,
      customer_lng: customerLng,
      customer_district: customerDistrict,
      notes,
    },
  };
}
