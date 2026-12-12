import { getDistrictCoords, isCityName, type CityName } from "./locations";

export interface SavedAddress {
  id: string;
  label: string;
  city: CityName;
  district: string;
  detail: string;
  latitude: number;
  longitude: number;
}

const STORAGE_PREFIX = "beresmi_saved_addresses_v1:";
const MAX_SAVED_ADDRESSES = 8;

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function loadSavedAddresses(userId?: string | null): SavedAddress[] {
  if (!userId || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === "object")
      )
      .map((item): SavedAddress | null => {
        const cityRaw = String(item.city ?? "");
        if (!isCityName(cityRaw)) return null;
        const district = String(item.district ?? "").trim();
        const label = String(item.label ?? "").trim();
        if (!district || !label) return null;
        const fallback = getDistrictCoords(cityRaw, district);
        const latitude =
          typeof item.latitude === "number" && Number.isFinite(item.latitude)
            ? item.latitude
            : fallback.latitude;
        const longitude =
          typeof item.longitude === "number" && Number.isFinite(item.longitude)
            ? item.longitude
            : fallback.longitude;
        return {
          id: String(item.id || `${Date.now()}-${Math.random()}`),
          label: label.slice(0, 40),
          city: cityRaw,
          district,
          detail: String(item.detail ?? "").trim().slice(0, 140),
          latitude,
          longitude,
        };
      })
      .filter((item): item is SavedAddress => item !== null)
      .slice(0, MAX_SAVED_ADDRESSES);
  } catch {
    return [];
  }
}

export function persistSavedAddresses(
  userId: string,
  addresses: SavedAddress[]
): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getStorageKey(userId),
      JSON.stringify(addresses.slice(0, MAX_SAVED_ADDRESSES))
    );
  } catch {
    // Ignore quota/storage errors in private mode
  }
}

export function addSavedAddress(
  userId: string,
  input: {
    label: string;
    city: CityName;
    district: string;
    detail?: string;
  }
): { ok: true; addresses: SavedAddress[] } | { ok: false; error: string } {
  const label = input.label.trim().slice(0, 40);
  if (label.length < 2) {
    return { ok: false, error: "Label alamat minimal 2 karakter (mis. Rumah)." };
  }
  const existing = loadSavedAddresses(userId);
  if (existing.length >= MAX_SAVED_ADDRESSES) {
    return {
      ok: false,
      error: `Maksimal ${MAX_SAVED_ADDRESSES} alamat tersimpan. Hapus salah satu terlebih dahulu.`,
    };
  }
  const coords = getDistrictCoords(input.city, input.district);
  const nextItem: SavedAddress = {
    id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    city: input.city,
    district: input.district,
    detail: (input.detail ?? "").trim().slice(0, 140),
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
  const updated = [nextItem, ...existing];
  persistSavedAddresses(userId, updated);
  return { ok: true, addresses: updated };
}

export function removeSavedAddress(
  userId: string,
  addressId: string
): SavedAddress[] {
  const existing = loadSavedAddresses(userId);
  const updated = existing.filter((a) => a.id !== addressId);
  persistSavedAddresses(userId, updated);
  return updated;
}
