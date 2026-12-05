"use client";

import React, { useState } from "react";
import { Crosshair, Loader2, MapPin, Save } from "lucide-react";
import DynamicLeafletMap from "./DynamicLeafletMap";
import { OFFICIAL_CATEGORIES, type ServiceCategory } from "@/lib/categories";
import {
  CITIES,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
  getDistrictCoords,
  getDistrictsForCity,
  type CityName,
} from "@/lib/locations";
import type { ProviderProfile } from "@/lib/types";

interface ProviderFormProps {
  mode: "create" | "edit";
  initialData?: ProviderProfile;
  onSuccess: (provider: ProviderProfile) => void;
}

export function ProviderForm({
  mode,
  initialData,
  onSuccess,
}: ProviderFormProps) {
  const initialCity: CityName = initialData?.city ?? DEFAULT_CITY;
  const initialDistrict = initialData?.district ?? DEFAULT_DISTRICT;
  const initialCoords = initialData
    ? { latitude: initialData.latitude, longitude: initialData.longitude }
    : getDistrictCoords(initialCity, initialDistrict);

  const [businessName, setBusinessName] = useState(
    initialData?.business_name ?? ""
  );
  const [category, setCategory] = useState<ServiceCategory>(
    initialData?.category ?? OFFICIAL_CATEGORIES[0]
  );
  const [priceEstimate, setPriceEstimate] = useState(
    initialData?.price_estimate ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [city, setCity] = useState<CityName>(initialCity);
  const [district, setDistrict] = useState<string>(initialDistrict);
  const [latitude, setLatitude] = useState<number>(initialCoords.latitude);
  const [longitude, setLongitude] = useState<number>(initialCoords.longitude);

  const [locatingGps, setLocatingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const districtOptions = getDistrictsForCity(city);

  function handleCityChange(nextCity: CityName) {
    setCity(nextCity);
    const nextDistricts = getDistrictsForCity(nextCity);
    const firstDistrict = nextDistricts[0]?.name ?? "";
    setDistrict(firstDistrict);
    if (mode === "create") {
      const coords = getDistrictCoords(nextCity, firstDistrict);
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
    }
  }

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    if (mode === "create") {
      const coords = getDistrictCoords(city, nextDistrict);
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
    }
  }

  function centerMapToDistrict() {
    const coords = getDistrictCoords(city, district);
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
  }

  function useCurrentGps() {
    if (!navigator.geolocation) {
      setErrorMsg("Browser Anda tidak mendukung deteksi GPS.");
      return;
    }
    setLocatingGps(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLocatingGps(false);
      },
      () => {
        setErrorMsg(
          "Gagal mengambil lokasi GPS. Silakan geser pin langsung di peta OpenStreetMap."
        );
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "create" ? "/api/providers" : "/api/providers/me";
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: businessName,
          category,
          price_estimate: priceEstimate,
          description,
          city,
          district,
          latitude,
          longitude,
        }),
      });

      const data = (await res.json()) as {
        provider?: ProviderProfile;
        error?: string;
      };

      if (!res.ok || !data.provider) {
        setErrorMsg(data.error ?? "Gagal menyimpan profil penyedia jasa.");
        return;
      }

      onSuccess(data.provider);
    } catch {
      setErrorMsg("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="business_name"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Nama Usaha / Pribadi
          </label>
          <input
            id="business_name"
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Contoh: Dingin Jaya Servis AC Panakkukang"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="category"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kategori Jasa (Wajib 1 dari 6 Kategori Baku)
          </label>
          <select
            id="category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value as ServiceCategory)}
            className={inputClass}
          >
            {OFFICIAL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="price_estimate"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Estimasi Tarif
          </label>
          <input
            id="price_estimate"
            type="text"
            required
            maxLength={100}
            value={priceEstimate}
            onChange={(e) => setPriceEstimate(e.target.value)}
            placeholder="Contoh: Rp 75.000 - Rp 150.000 / kunjungan"
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="description"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Deskripsi Layanan & Keahlian
          </label>
          <textarea
            id="description"
            required
            minLength={10}
            maxLength={1000}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan layanan yang Anda tangani, cakupan pengerjaan, dan jam operasional."
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
          />
        </div>

        <div>
          <label
            htmlFor="city"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kota / Kabupaten
          </label>
          <select
            id="city"
            required
            value={city}
            onChange={(e) => handleCityChange(e.target.value as CityName)}
            className={inputClass}
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="district"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kecamatan
          </label>
          <select
            id="district"
            required
            value={district}
            onChange={(e) => handleDistrictChange(e.target.value)}
            className={inputClass}
          >
            {districtOptions.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-heading text-sm font-bold text-[#0F172A]">
              Titik Lokasi Peta (OpenStreetMap)
            </h3>
            <p className="text-xs text-[#475569]">
              Geser pin atau klik pada peta untuk menentukan titik lokasi usaha yang akurat.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={centerMapToDistrict}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#ECFDF5]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#047857]" />
              Pusat Kec. {district}
            </button>
            <button
              type="button"
              onClick={useCurrentGps}
              disabled={locatingGps}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70 disabled:opacity-60"
            >
              {locatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" />
              )}
              Gunakan GPS Saya
            </button>
          </div>
        </div>

        <DynamicLeafletMap
          mode="picker"
          latitude={latitude}
          longitude={longitude}
          heightClass="h-[280px] sm:h-[320px]"
          onLocationChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] tabular-nums">
          <span>
            Koordinat terpilih:{" "}
            <strong className="text-[#0F172A]">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </strong>
          </span>
          <span className="text-[#64748B]">
            Peta oleh OpenStreetMap & Leaflet
          </span>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#065F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyimpan Profil...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            {mode === "create"
              ? "Simpan & Mulai Terima Order"
              : "Simpan Perubahan Profil"}
          </>
        )}
      </button>
    </form>
  );
}
