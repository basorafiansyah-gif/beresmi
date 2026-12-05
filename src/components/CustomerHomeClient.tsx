"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT_EXPO, SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertCircle,
  ArrowRight,
  Crosshair,
  Loader2,
  MapPin,
  Radio,
  Search,
  SlidersHorizontal,
  WifiOff,
  Check,
  MessageSquare,
} from "lucide-react";
import { CATEGORY_LIST, type ServiceCategory } from "@/lib/categories";
import {
  CITIES,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
  getDistrictCoords,
  getDistrictsForCity,
  type CityName,
} from "@/lib/locations";
import type { ServiceRequestStatus } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";

interface CustomerHomeClientProps {
  activeRequest: { id: string; status: ServiceRequestStatus } | null;
}

export function CustomerHomeClient({
  activeRequest,
}: CustomerHomeClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const defaultCoords = getDistrictCoords(DEFAULT_CITY, DEFAULT_DISTRICT);

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>(
    CATEGORY_LIST[1].name
  );
  const [locationMode, setLocationMode] = useState<"gps" | "manual">("manual");
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "detecting" | "granted" | "fallback" | "out_of_region"
  >("idle");
  const [selectedCity, setSelectedCity] = useState<CityName>(DEFAULT_CITY);
  const [selectedDistrict, setSelectedDistrict] =
    useState<string>(DEFAULT_DISTRICT);
  const [lat, setLat] = useState<number>(defaultCoords.latitude);
  const [lng, setLng] = useState<number>(defaultCoords.longitude);

  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictRequestId, setConflictRequestId] = useState<string | null>(
    null
  );

  const onGpsSuccess = useCallback((pos: GeolocationPosition) => {
    const nextLat = Number(pos.coords.latitude.toFixed(6));
    const nextLng = Number(pos.coords.longitude.toFixed(6));
    const inRegion =
      nextLat >= -6.0 &&
      nextLat <= -4.5 &&
      nextLng >= 119.0 &&
      nextLng <= 120.3;

    if (!inRegion) {
      setLocationMode("manual");
      setGpsStatus("out_of_region");
      return;
    }

    setLat(nextLat);
    setLng(nextLng);
    setLocationMode("gps");
    setGpsStatus("granted");
  }, []);

  const onGpsError = useCallback(() => {
    setLocationMode("manual");
    setGpsStatus("fallback");
  }, []);

  function handleDetectGpsClick() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationMode("manual");
      setGpsStatus("fallback");
      return;
    }
    setGpsStatus("detecting");
    navigator.geolocation.getCurrentPosition(onGpsSuccess, onGpsError, {
      enableHighAccuracy: false,
      timeout: 6500,
      maximumAge: 60000,
    });
  }

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(onGpsSuccess, onGpsError, {
      enableHighAccuracy: false,
      timeout: 6500,
      maximumAge: 60000,
    });
  }, [onGpsSuccess, onGpsError]);

  function handleSelectManualLocation() {
    const coords = getDistrictCoords(selectedCity, selectedDistrict);
    setLat(coords.latitude);
    setLng(coords.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
  }

  function handleCityChange(nextCity: CityName) {
    setSelectedCity(nextCity);
    const districts = getDistrictsForCity(nextCity);
    const first = districts[0]?.name ?? DEFAULT_DISTRICT;
    setSelectedDistrict(first);
    const coords = getDistrictCoords(nextCity, first);
    setLat(coords.latitude);
    setLng(coords.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
  }

  function handleDistrictChange(nextDistrict: string) {
    setSelectedDistrict(nextDistrict);
    const coords = getDistrictCoords(selectedCity, nextDistrict);
    setLat(coords.latitude);
    setLng(coords.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
  }

  const locationLabel =
    locationMode === "gps"
      ? `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`
      : `Kec. ${selectedDistrict}, ${selectedCity}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setConflictRequestId(null);

    if (!isOnline) {
      setErrorMsg("Koneksi internet terputus. Aktifkan internet untuk mencari penyedia jasa.");
      return;
    }

    if (!user) {
      router.push("/login?next=/");
      return;
    }

    if (user.role !== "customer") {
      setErrorMsg(
        "Anda sedang masuk sebagai non-customer. Silakan masuk dengan akun Customer untuk memesan jasa."
      );
      return;
    }

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length < 5) {
      setErrorMsg("Mohon tuliskan kebutuhan Anda minimal 5 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: selectedCategory,
          customer_lat: lat,
          customer_lng: lng,
          customer_district: locationLabel,
          notes: trimmedNotes,
        }),
      });

      const data = (await res.json()) as {
        request?: { id: string; status: ServiceRequestStatus };
        error?: string;
        active_request_id?: string | null;
      };

      if (!res.ok || !data.request) {
        if (data.active_request_id) {
          setConflictRequestId(data.active_request_id);
        }
        setErrorMsg(data.error ?? "Gagal memulai pencarian penyedia jasa.");
        return;
      }

      router.push(`/request/${data.request.id}/matching`);
    } catch {
      setErrorMsg("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const districtOptions = getDistrictsForCity(selectedCity);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Active Request Resume Banner */}
      {activeRequest && (
        <section className="flex flex-col justify-between gap-3 rounded-[14px] border border-[#0F766E]/30 bg-[#F0FDFA] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-white">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-sm font-bold text-[#0F172A]">
                {activeRequest.status === "searching"
                  ? "Pencarian penyedia jasa sedang berlangsung"
                  : "Anda memiliki layanan aktif di ruang chat"}
              </p>
              <p className="text-xs text-[#475569]">
                Lanjutkan memantau status pencocokan atau percakapan Anda.
              </p>
            </div>
          </div>
          <Link
            href={
              activeRequest.status === "searching"
                ? `/request/${activeRequest.id}/matching`
                : `/chat/${activeRequest.id}`
            }
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#115E59]"
          >
            Lanjutkan Sekarang
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        className="relative overflow-hidden rounded-[18px] bg-[#0F766E] p-5 text-white shadow-lg sm:p-8"
      >
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.15, 1], opacity: [0.18, 0.3, 0.18] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white"
        />
        <span className="relative inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
          <span className="relative flex h-2 w-2">
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
              className="absolute inline-flex h-full w-full rounded-full bg-[#4ADE80]"
            />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
          </span>
          Dispatch Real-Time • 3 Kandidat Terdekat × 60 Detik
        </span>
        <h1 className="relative mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Panggil Tukang & Teknisi Terdekat di Makassar, Maros, dan Gowa
        </h1>
        <p className="relative mt-2 max-w-2xl text-sm text-white/85 sm:text-base">
          Pilih jenis jasa, tentukan lokasi, lalu kami hubungkan ke penyedia jasa terdekat yang sedang Online dalam hitungan detik.
        </p>

        <ol className="relative mt-5 grid gap-2.5 sm:grid-cols-3">
          {[
            { icon: Search, title: "1. Pilih Jasa", desc: "Kategori & lokasi Anda" },
            { icon: Radio, title: "2. Dicocokkan", desc: "3 mitra terdekat, 60 detik" },
            { icon: MessageSquare, title: "3. Chat Langsung", desc: "Sepakati jadwal & biaya" },
          ].map((step, i) => (
            <motion.li
              key={step.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO, delay: 0.25 + i * 0.1 }}
              className="flex items-center gap-3 rounded-[12px] bg-white/10 px-3.5 py-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#0F766E]">
                <step.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{step.title}</span>
                <span className="block text-xs text-white/80">{step.desc}</span>
              </span>
            </motion.li>
          ))}
        </ol>

        {/* Provider quick entry hint if logged in as provider */}
        {user?.role === "provider" && (
          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-xs text-[#B45309]">
            <span className="font-semibold">
              Anda masuk sebagai Penyedia Jasa ({user.full_name}).
            </span>
            <Link
              href={
                user.has_provider_profile
                  ? "/provider/dashboard"
                  : "/onboarding/provider"
              }
              className="font-bold underline"
            >
              Buka Dashboard Mitra →
            </Link>
          </div>
        )}
      </motion.section>

      {/* Main Dispatch Form */}
      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...STATE_TRANSITION, delay: 0.05 }}
        onSubmit={handleSubmit}
        className="space-y-6 rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
      >
        {/* Step 1: 6 Categories */}
        <div>
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            1. Pilih Kategori Jasa
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Tepat 6 kategori layanan lokal tersedia untuk dispatch instan.
          </p>

          <div
            className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
            role="radiogroup"
            aria-label="Pilih kategori jasa"
          >
            {CATEGORY_LIST.map((cat, index) => {
              const active = selectedCategory === cat.name;
              return (
                <motion.button
                  key={cat.slug}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ ...SPRING_TACTILE, delay: index * 0.05 }}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`relative flex min-h-[84px] items-start gap-3 overflow-hidden rounded-[14px] border-2 p-4 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 ${
                    active
                      ? "border-[#0F766E] text-white"
                      : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0F766E]/50"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-category-active"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[12px] bg-[#0F766E]"
                    />
                  )}
                  <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.icon_url}
                      alt=""
                      className="h-6 w-6"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="relative z-10 min-w-0 flex-1">
                    <span className="block text-sm font-extrabold">
                      {cat.name}
                    </span>
                    <span
                      className={`mt-0.5 block text-xs ${
                        active ? "text-white/85" : "text-[#64748B]"
                      }`}
                    >
                      {cat.shortDesc}
                    </span>
                  </span>
                  <AnimatePresence initial={false}>
                    {active && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={SPRING_TACTILE}
                        className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#0F766E]"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Location (GPS or Makassar/Maros/Gowa District Fallback) */}
        <div className="border-t border-[#E2E8F0] pt-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                2. Lokasi Anda
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Digunakan untuk mencari penyedia jasa terdekat via rumus Haversine.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDetectGpsClick}
                disabled={gpsStatus === "detecting"}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  locationMode === "gps"
                    ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                {gpsStatus === "detecting" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Crosshair className="h-4 w-4" />
                )}
                {gpsStatus === "detecting" ? "Mendeteksi GPS..." : "Pakai GPS"}
              </button>

              <button
                type="button"
                onClick={handleSelectManualLocation}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  locationMode === "manual"
                    ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Pilih Kecamatan
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A]">
            <MapPin className="h-4 w-4 shrink-0 text-[#0F766E]" />
            <span>
              {locationMode === "gps" ? (
                <>
                  Titik lokasi dari <strong>GPS Perangkat</strong>{" "}
                  <span className="text-[#64748B] tabular-nums">
                    ({lat.toFixed(5)}, {lng.toFixed(5)})
                  </span>
                </>
              ) : (
                <>
                  Titik acuan:{" "}
                  <strong>
                    Kec. {selectedDistrict}, {selectedCity}
                  </strong>{" "}
                  <span className="text-[#64748B] tabular-nums">
                    ({lat.toFixed(4)}, {lng.toFixed(4)})
                  </span>
                </>
              )}
            </span>
          </div>

          <AnimatePresence initial={false}>
            {gpsStatus === "out_of_region" && (
              <motion.p
                data-testid="out-of-region-notice"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={STATE_TRANSITION}
                className="mt-2 rounded-[10px] border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#B45309]"
              >
                GPS terdeteksi di luar wilayah operasional Makassar, Maros, & Gowa. Lokasi otomatis dialihkan ke titik acuan kecamatan.
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="req-city"
                className="mb-1 block text-xs font-semibold text-[#475569]"
              >
                Kota / Kabupaten
              </label>
              <select
                id="req-city"
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value as CityName)}
                className="min-h-[44px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="req-district"
                className="mb-1 block text-xs font-semibold text-[#475569]"
              >
                Kecamatan
              </label>
              <select
                id="req-district"
                value={selectedDistrict}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="min-h-[44px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              >
                {districtOptions.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Step 3: Request Notes */}
        <div className="border-t border-[#E2E8F0] pt-5">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="req-notes"
              className="font-heading text-base font-bold text-[#0F172A]"
            >
              3. Catatan Kebutuhan
            </label>
            <span className="text-xs text-[#64748B] tabular-nums">
              {notes.length}/500
            </span>
          </div>
          <textarea
            id="req-notes"
            required
            minLength={5}
            maxLength={500}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Jelaskan keluhan, alamat patokan, atau detail pengerjaan (mis. Cuci 2 AC kamar, air menetes di Jl. Pengayoman)..."
            className="w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
          />
        </div>

        <AnimatePresence initial={false}>
          {errorMsg && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={STATE_TRANSITION}
              className="flex flex-col justify-between gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C] sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <WifiOff className="h-4 w-4 shrink-0" />
                )}
                <span>{errorMsg}</span>
              </div>
              {conflictRequestId && (
                <Link
                  href={`/request/${conflictRequestId}/matching`}
                  className="shrink-0 font-bold underline"
                >
                  Lihat Pesanan Aktif →
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="submit"
          whileTap={{ scale: 0.985 }}
          transition={SPRING_TACTILE}
          disabled={submitting || !isOnline}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#0F766E] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Memulai Pencarian Real-Time...
            </>
          ) : !user ? (
            <>
              <Search className="h-5 w-5" />
              Masuk & Cari Penyedia Jasa
            </>
          ) : (
            <>
              <Search className="h-5 w-5" />
              Cari Penyedia Jasa
            </>
          )}
        </motion.button>
      </motion.form>
    </div>
  );
}
