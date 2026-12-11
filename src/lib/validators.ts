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
  phone: string;
  experience_years: number;
  service_area_note: string;
  id_card_photo_url: string | null;
  portfolio_photo_url: string | null;
}

export interface ValidatedRequestPayload {
  category: ServiceCategory;
  customer_lat: number;
  customer_lng: number;
  customer_district: string;
  notes: string;
  photo_url: string | null;
}

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_DATA_URL_RE =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function validatePhotoDataUrl(
  raw: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Format lampiran foto tidak valid." };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (trimmed.length > 3_000_000) {
    return {
      ok: false,
      error: "Ukuran foto terlalu besar. Maksimal 2 MB setelah diproses.",
    };
  }

  const match = PHOTO_DATA_URL_RE.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: "Format foto harus JPG, PNG, atau WEBP yang valid.",
    };
  }

  const mimeSubtype = match[1];
  const base64Body = match[2];
  const bytes = Buffer.from(base64Body, "base64");

  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
    return {
      ok: false,
      error: "Ukuran foto tidak valid atau melebihi batas 2 MB.",
    };
  }

  const isValidJpeg =
    mimeSubtype === "jpeg" &&
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const isValidPng =
    mimeSubtype === "png" &&
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isValidWebp =
    mimeSubtype === "webp" &&
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP";

  if (!isValidJpeg && !isValidPng && !isValidWebp) {
    return {
      ok: false,
      error: "Isi file gambar tidak cocok dengan format JPG, PNG, atau WEBP.",
    };
  }

  return { ok: true, value: trimmed };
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
  const phone = String(input.phone ?? "").trim();
  const rawExperience =
    input.experience_years === undefined ||
    input.experience_years === null ||
    input.experience_years === ""
      ? 0
      : parseStrictNumber(input.experience_years);
  const serviceAreaNote = String(input.service_area_note ?? "").trim();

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

  if (phone && !/^[0-9+\-\s()]{8,20}$/.test(phone)) {
    return {
      ok: false,
      error:
        "Format nomor telepon/WhatsApp tidak valid (gunakan 8–20 digit angka).",
    };
  }

  if (
    !Number.isFinite(rawExperience) ||
    rawExperience < 0 ||
    rawExperience > 60
  ) {
    return {
      ok: false,
      error: "Pengalaman kerja harus berupa angka 0 hingga 60 tahun.",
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

  if (serviceAreaNote.length > 300) {
    return {
      ok: false,
      error: "Catatan area layanan maksimal 300 karakter.",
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

  const idCardCheck = validatePhotoDataUrl(input.id_card_photo_url);
  if (!idCardCheck.ok) {
    return {
      ok: false,
      error: `Foto identitas: ${idCardCheck.error}`,
    };
  }

  const portfolioCheck = validatePhotoDataUrl(input.portfolio_photo_url);
  if (!portfolioCheck.ok) {
    return {
      ok: false,
      error: `Foto peralatan/portofolio: ${portfolioCheck.error}`,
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
      phone,
      experience_years: Math.round(rawExperience),
      service_area_note: serviceAreaNote,
      id_card_photo_url: idCardCheck.value,
      portfolio_photo_url: portfolioCheck.value,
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

  const photoCheck = validatePhotoDataUrl(input.photo_url);
  if (!photoCheck.ok) {
    return { ok: false, error: photoCheck.error };
  }

  return {
    ok: true,
    data: {
      category,
      customer_lat: customerLat,
      customer_lng: customerLng,
      customer_district: customerDistrict,
      notes,
      photo_url: photoCheck.value,
    },
  };
}
