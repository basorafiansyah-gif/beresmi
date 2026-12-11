"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  Save,
  Trash2,
} from "lucide-react";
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
import { processOrderPhotoFile } from "@/lib/image-upload";
import type { ProviderProfile } from "@/lib/types";

interface ProviderFormProps {
  mode: "create" | "edit";
  initialData?: ProviderProfile;
  resubmitOnSave?: boolean;
  onSuccess: (provider: ProviderProfile) => void;
}

export function ProviderForm({
  mode,
  initialData,
  resubmitOnSave = false,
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
  const [phone, setPhone] = useState(initialData?.phone ?? "");
  const [experienceYears, setExperienceYears] = useState<string>(
    initialData?.experience_years ? String(initialData.experience_years) : ""
  );
  const [priceEstimate, setPriceEstimate] = useState(
    initialData?.price_estimate ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [serviceAreaNote, setServiceAreaNote] = useState(
    initialData?.service_area_note ?? ""
  );
  const [city, setCity] = useState<CityName>(initialCity);
  const [district, setDistrict] = useState<string>(initialDistrict);
  const [latitude, setLatitude] = useState<number>(initialCoords.latitude);
  const [longitude, setLongitude] = useState<number>(initialCoords.longitude);

  const [idCardPhotoUrl, setIdCardPhotoUrl] = useState<string | null>(
    initialData?.id_card_photo_url ?? null
  );
  const [portfolioPhotoUrl, setPortfolioPhotoUrl] = useState<string | null>(
    initialData?.portfolio_photo_url ?? null
  );
  const [processingPhoto, setProcessingPhoto] = useState<
    "id_card" | "portfolio" | null
  >(null);

  const [locatingGps, setLocatingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const idCardInputRef = useRef<HTMLInputElement | null>(null);
  const portfolioInputRef = useRef<HTMLInputElement | null>(null);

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

  async function handlePhotoUpload(
    target: "id_card" | "portfolio",
    file: File | null | undefined
  ) {
    if (!file) return;
    setProcessingPhoto(target);
    setErrorMsg(null);
    const res = await processOrderPhotoFile(file);
    setProcessingPhoto(null);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    if (target === "id_card") {
      setIdCardPhotoUrl(res.photo.dataUrl);
    } else {
      setPortfolioPhotoUrl(res.photo.dataUrl);
    }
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
          phone,
          experience_years: experienceYears ? Number(experienceYears) : 0,
          price_estimate: priceEstimate,
          description,
          service_area_note: serviceAreaNote,
          city,
          district,
          latitude,
          longitude,
          id_card_photo_url: idCardPhotoUrl,
          portfolio_photo_url: portfolioPhotoUrl,
          resubmit: resubmitOnSave,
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
    "min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="edit_business_name"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Nama Usaha / Pribadi
          </label>
          <input
            id="edit_business_name"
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
            htmlFor="edit_category"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kategori Jasa
          </label>
          <select
            id="edit_category"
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
            htmlFor="edit_price_estimate"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Estimasi Tarif
          </label>
          <input
            id="edit_price_estimate"
            type="text"
            required
            maxLength={100}
            value={priceEstimate}
            onChange={(e) => setPriceEstimate(e.target.value)}
            placeholder="Contoh: Rp 75.000 - Rp 150.000 / kunjungan"
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="edit_phone"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Nomor WhatsApp / Telepon
          </label>
          <input
            id="edit_phone"
            type="tel"
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Contoh: 0812-4100-1234"
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="edit_experience_years"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Pengalaman Kerja (Tahun)
          </label>
          <input
            id="edit_experience_years"
            type="number"
            min={0}
            max={60}
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            placeholder="Contoh: 3"
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="edit_description"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Deskripsi Layanan & Keahlian
          </label>
          <textarea
            id="edit_description"
            required
            minLength={10}
            maxLength={1000}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan layanan yang Anda tangani, cakupan pengerjaan, dan jam operasional."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="edit_service_area_note"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Catatan Wilayah & Jam Operasional (Opsional)
          </label>
          <input
            id="edit_service_area_note"
            type="text"
            maxLength={300}
            value={serviceAreaNote}
            onChange={(e) => setServiceAreaNote(e.target.value)}
            placeholder="Contoh: Melayani Panakkukang & Rappocini setiap hari 08:00 - 20:00 WITA"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="edit_city"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kota / Kabupaten
          </label>
          <select
            id="edit_city"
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
            htmlFor="edit_district"
            className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
          >
            Kecamatan
          </label>
          <select
            id="edit_district"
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

      {/* Verification Documents Update */}
      <div className="grid gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold text-[#0F172A]">
            Foto Identitas / Kartu Usaha (Opsional)
          </p>
          <input
            ref={idCardInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) =>
              void handlePhotoUpload("id_card", e.target.files?.[0])
            }
          />
          {idCardPhotoUrl ? (
            <div className="mt-2 space-y-2">
              <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={idCardPhotoUrl}
                  alt="Foto identitas usaha"
                  className="h-32 w-full object-cover"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => idCardInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#ECFDF5]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Ganti
                </button>
                <button
                  type="button"
                  onClick={() => setIdCardPhotoUrl(null)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 text-xs font-semibold text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => idCardInputRef.current?.click()}
              disabled={processingPhoto === "id_card"}
              className="mt-2 flex min-h-[76px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-3 text-xs font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]"
            >
              {processingPhoto === "id_card" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              Unggah Foto Identitas
            </button>
          )}
        </div>

        <div>
          <p className="text-xs font-bold text-[#0F172A]">
            Foto Peralatan / Portofolio (Opsional)
          </p>
          <input
            ref={portfolioInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) =>
              void handlePhotoUpload("portfolio", e.target.files?.[0])
            }
          />
          {portfolioPhotoUrl ? (
            <div className="mt-2 space-y-2">
              <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={portfolioPhotoUrl}
                  alt="Foto peralatan atau portofolio kerja"
                  className="h-32 w-full object-cover"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => portfolioInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#ECFDF5]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Ganti
                </button>
                <button
                  type="button"
                  onClick={() => setPortfolioPhotoUrl(null)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 text-xs font-semibold text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => portfolioInputRef.current?.click()}
              disabled={processingPhoto === "portfolio"}
              className="mt-2 flex min-h-[76px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-3 text-xs font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]"
            >
              {processingPhoto === "portfolio" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              Unggah Foto Portofolio
            </button>
          )}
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
        disabled={submitting || processingPhoto !== null}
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
            {resubmitOnSave
              ? "Simpan Perbaikan & Ajukan Ulang Verifikasi"
              : mode === "create"
                ? "Kirim Pendaftaran untuk Verifikasi"
                : "Simpan Perubahan Profil"}
          </>
        )}
      </button>
    </form>
  );
}
