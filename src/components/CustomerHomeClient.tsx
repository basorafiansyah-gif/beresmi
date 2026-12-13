"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  WifiOff,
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
import {
  processOrderPhotoFile,
  type ProcessedOrderPhoto,
} from "@/lib/image-upload";
import { loadSavedAddresses, type SavedAddress } from "@/lib/saved-addresses";
import { isAdminRole, type ServiceRequestStatus } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";

interface CustomerHomeClientProps {
  activeRequest: { id: string; status: ServiceRequestStatus } | null;
}

const CATEGORY_QUICK_NOTES: Record<ServiceCategory, string[]> = {
  "Tukang Bangunan": [
    "Atap rumah bocor",
    "Pasang/perbaiki keramik",
    "Cat dinding rumah",
  ],
  "Servis AC/Elektronik": [
    "Cuci AC rumah",
    "AC tidak dingin / isi freon",
    "AC menetes air",
  ],
  "Jasa Jahit": [
    "Vermak potong celana",
    "Ganti resleting baju",
    "Jahit seragam / gamis",
  ],
  "Sedot WC": [
    "Septic tank penuh",
    "WC / kloset tersumbat",
    "Saluran kamar mandi mampet",
  ],
  "Tukang Ledeng/Pipa": [
    "Pipa air bocor",
    "Pompa air tidak menyala",
    "Ganti kran / pasang tandon",
  ],
  "Servis Motor/Mobil Panggilan": [
    "Motor/mobil mogok di lokasi",
    "Ganti oli panggilan",
    "Jumper / ganti aki",
  ],
};

export function CustomerHomeClient({ activeRequest }: CustomerHomeClientProps) {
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
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);

  const [notes, setNotes] = useState<string>("");
  const [photo, setPhoto] = useState<ProcessedOrderPhoto | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictRequestId, setConflictRequestId] = useState<string | null>(
    null
  );

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const locationSectionRef = useRef<HTMLDivElement | null>(null);

  const isCustomer = user?.role === "customer";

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
    setActiveSavedId(null);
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

  useEffect(() => {
    const t = setTimeout(() => {
      setSavedAddresses(
        user?.id && user.role === "customer"
          ? loadSavedAddresses(user.id)
          : []
      );
    }, 0);
    return () => clearTimeout(t);
  }, [user?.id, user?.role]);

  function handleSelectSavedAddress(addr: SavedAddress) {
    setSelectedCity(addr.city);
    setSelectedDistrict(addr.district);
    setLat(addr.latitude);
    setLng(addr.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
    setActiveSavedId(addr.id);
    if (addr.detail && !notes.trim()) {
      setNotes(`Patokan: ${addr.detail}. `);
    }
  }

  function handleSelectManualLocation() {
    const coords = getDistrictCoords(selectedCity, selectedDistrict);
    setLat(coords.latitude);
    setLng(coords.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
    setActiveSavedId(null);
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
    setActiveSavedId(null);
  }

  function handleDistrictChange(nextDistrict: string) {
    setSelectedDistrict(nextDistrict);
    const coords = getDistrictCoords(selectedCity, nextDistrict);
    setLat(coords.latitude);
    setLng(coords.longitude);
    setLocationMode("manual");
    setGpsStatus("fallback");
    setActiveSavedId(null);
  }

  const locationLabel =
    locationMode === "gps"
      ? `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`
      : `Kec. ${selectedDistrict}, ${selectedCity}`;

  const shortLocationLabel =
    locationMode === "gps"
      ? "GPS Perangkat Aktif"
      : `Kec. ${selectedDistrict}, ${selectedCity}`;

  function applyQuickNote(snippet: string) {
    setNotes((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      if (trimmed.toLowerCase().includes(snippet.toLowerCase())) return prev;
      return `${trimmed}, ${snippet.toLowerCase()}`.slice(0, 500);
    });
  }

  async function handlePhotoFile(file: File | null | undefined) {
    if (!file) return;
    setProcessingPhoto(true);
    setPhotoError(null);
    const result = await processOrderPhotoFile(file);
    setProcessingPhoto(false);

    if (!result.ok) {
      setPhotoError(result.error);
      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
      return;
    }

    setPhoto(result.photo);
  }

  function handlePhotoInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    void handlePhotoFile(file);
  }

  function handleRemovePhoto() {
    setPhoto(null);
    setPhotoError(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setConflictRequestId(null);

    if (!isOnline) {
      setErrorMsg(
        "Koneksi internet terputus. Aktifkan internet untuk mengirim pesanan jasa."
      );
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

    if (processingPhoto) {
      setErrorMsg(
        "Foto masih diproses. Tunggu sebentar sebelum mengirim pesanan."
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
          photo_url: photo?.dataUrl ?? null,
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
        setErrorMsg(data.error ?? "Gagal mengirim pesanan jasa.");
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
  const firstName = user?.full_name?.split(" ")[0] ?? "";
  const activeCatMeta =
    CATEGORY_LIST.find((c) => c.name === selectedCategory) ?? CATEGORY_LIST[0];
  const notesReady = notes.trim().length >= 5;

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-5">
      {/* Active Request Resume Banner */}
      {activeRequest && (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-sm font-bold text-[#0F172A]">
                {activeRequest.status === "searching"
                  ? "Menunggu konfirmasi mitra"
                  : "Pesanan aktif di ruang chat"}
              </p>
              <p className="truncate text-xs text-[#065F46]">
                {activeRequest.status === "searching"
                  ? "Ketuk untuk pantau status pesanan."
                  : "Lanjutkan koordinasi dengan mitra."}
              </p>
            </div>
          </div>
          <Link
            href={
              activeRequest.status === "searching"
                ? `/request/${activeRequest.id}/matching`
                : `/chat/${activeRequest.id}`
            }
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            Buka
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Adaptive App Header Card */}
      <section className="rounded-2xl bg-[#047857] bg-ops-grid p-4 text-white shadow-sm shadow-[#047857]/15 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D1FAE5]">
              <span
                className="h-2 w-2 rounded-full bg-[#10B981]"
                aria-hidden="true"
              />
              {firstName
                ? `Halo, ${firstName}`
                : "Jasa Lokal Makassar • Maros • Gowa"}
            </span>
            <h1 className="mt-1.5 font-heading text-xl font-extrabold leading-snug tracking-tight text-white sm:text-2xl lg:text-3xl">
              Butuh tukang atau teknisi terdekat?
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/90 sm:text-sm">
              Pilih layanan, pastikan lokasi pengerjaan, lalu kirim keluhan Anda dalam 3 langkah cepat.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              locationSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              })
            }
            className="inline-flex min-h-[40px] max-w-full shrink-0 items-center gap-2 self-start rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:self-center"
          >
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-[#A7F3D0]"
              aria-hidden="true"
            />
            <span className="truncate">{shortLocationLabel}</span>
          </button>
        </div>

        {user?.role === "provider" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#92400E]">
            <span className="font-semibold">
              Anda masuk sebagai Mitra ({user.full_name}).
            </span>
            <Link
              href={
                user.has_provider_profile
                  ? "/provider/dashboard"
                  : "/onboarding/provider"
              }
              className="font-bold text-[#92400E] underline"
            >
              {user.has_provider_profile
                ? "Buka Dashboard Mitra →"
                : "Lanjutkan Pendaftaran →"}
            </Link>
          </div>
        )}

        {isAdminRole(user?.role) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#065F46]">
            <span className="font-semibold">
              Anda masuk sebagai Admin ({user?.full_name}). Kelola verifikasi mitra & laporan di Panel Admin.
            </span>
            <Link href="/admin" className="font-bold text-[#047857] underline">
              Buka Panel Admin →
            </Link>
          </div>
        )}
      </section>

      {/* Main Responsive Order Form (1-Col Mobile -> 12-Col Split Workspace on Laptop) */}
      <form
        id="dispatch-form"
        onSubmit={handleSubmit}
        className="grid min-w-0 scroll-mt-20 gap-5 lg:grid-cols-12 lg:items-start"
      >
        {/* LEFT / PRIMARY FLOW COLUMN */}
        <div className="min-w-0 space-y-4 lg:col-span-8">
          {/* Card 1: 6 Service Categories */}
          <section
            id="kategori-jasa"
            className="surface-card scroll-mt-20 rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-extrabold text-[#047857] tabular-nums">
                  1
                </span>
                <h2 className="font-heading text-sm font-bold text-[#0F172A] sm:text-base">
                  Pilih Layanan
                </h2>
              </div>
              <span className="max-w-[55%] truncate rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                {selectedCategory}
              </span>
            </div>

            <div
              className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Pilih kategori jasa"
            >
              {CATEGORY_LIST.map((cat) => {
                const active = selectedCategory === cat.name;
                return (
                  <motion.button
                    key={cat.slug}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`relative flex flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 sm:p-3.5 ${
                      active
                        ? "border-[#047857] ring-2 ring-[#047857]/15"
                        : "border-[#E2E8F0] bg-white hover:border-[#047857]/40 active:bg-[#F8FAFC]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-category-active"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[15px] bg-[#ECFDF5]"
                      />
                    )}

                    <div className="relative z-10 flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                          active
                            ? "border-[#A7F3D0] bg-white shadow-2xs"
                            : "border-[#E2E8F0] bg-[#F8FAFC]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cat.icon_url}
                          alt=""
                          className="h-5 w-5"
                          aria-hidden="true"
                        />
                      </span>

                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? "border-[#047857] bg-[#047857] text-white"
                            : "border-[#CBD5E1] bg-white"
                        }`}
                        aria-hidden="true"
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                    </div>

                    <div className="relative z-10 min-w-0">
                      <span className="block text-[13px] font-extrabold leading-snug text-[#0F172A] sm:text-sm">
                        {cat.name}
                      </span>
                      <span
                        className={`mt-0.5 line-clamp-1 block text-xs ${
                          active ? "text-[#065F46]" : "text-[#64748B]"
                        }`}
                      >
                        {cat.shortDesc}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Card 2: Location (Segmented Control + Customer-Only Saved Addresses) */}
          <section
            id="lokasi-anda"
            ref={locationSectionRef}
            className="surface-card scroll-mt-20 rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-extrabold text-[#047857] tabular-nums">
                  2
                </span>
                <h2 className="font-heading text-sm font-bold text-[#0F172A] sm:text-base">
                  Lokasi Pengerjaan
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  locationMode === "gps"
                    ? "bg-[#ECFDF5] text-[#047857]"
                    : "bg-[#F1F5F9] text-[#475569]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    locationMode === "gps" ? "bg-[#10B981]" : "bg-[#64748B]"
                  }`}
                  aria-hidden="true"
                />
                {locationMode === "gps" ? "GPS Aktif" : "Manual"}
              </span>
            </div>

            {/* 1-Tap Saved Addresses Quick Bar (Customer Only!) */}
            {isCustomer && (
              <div className="mt-3">
                {savedAddresses.length > 0 ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#475569]">
                        <Bookmark
                          className="h-3.5 w-3.5 text-[#047857]"
                          aria-hidden="true"
                        />
                        Alamat Tersimpan
                      </span>
                      <Link
                        href="/profile#alamat"
                        className="font-semibold text-[#047857] hover:underline"
                      >
                        Kelola
                      </Link>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                      {savedAddresses.map((addr) => {
                        const isPicked = activeSavedId === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => handleSelectSavedAddress(addr)}
                            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              isPicked
                                ? "border-[#047857] bg-[#047857] text-white"
                                : "border-[#D1FAE5] bg-[#F0FDF4] text-[#047857] hover:bg-[#ECFDF5]"
                            }`}
                          >
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {addr.label} • {addr.district}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B]">
                    <span>Simpan alamat Rumah/Kantor agar pesan lebih cepat</span>
                    <Link
                      href="/profile#alamat"
                      className="shrink-0 font-bold text-[#047857] hover:underline"
                    >
                      Atur →
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Native-style Segmented Control */}
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1">
              <button
                type="button"
                onClick={handleDetectGpsClick}
                disabled={gpsStatus === "detecting"}
                className={`relative inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  locationMode === "gps"
                    ? "text-[#047857]"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {locationMode === "gps" && (
                  <motion.span
                    layoutId="location-mode-pill"
                    transition={SPRING_TACTILE}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {gpsStatus === "detecting" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Crosshair className="h-4 w-4" />
                  )}
                  {gpsStatus === "detecting" ? "Mendeteksi..." : "Pakai GPS"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSelectManualLocation}
                className={`relative inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                  locationMode === "manual"
                    ? "text-[#047857]"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {locationMode === "manual" && (
                  <motion.span
                    layoutId="location-mode-pill"
                    transition={SPRING_TACTILE}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-4 w-4" />
                  Pilih Kecamatan
                </span>
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#0F172A]">
              <MapPin className="h-4 w-4 shrink-0 text-[#047857]" />
              <span className="truncate">
                {locationMode === "gps" ? (
                  <>
                    Titik lokasi{" "}
                    <strong className="tabular-nums">
                      ({lat.toFixed(5)}, {lng.toFixed(5)})
                    </strong>
                  </>
                ) : (
                  <>
                    Titik acuan:{" "}
                    <strong>
                      Kec. {selectedDistrict}, {selectedCity}
                    </strong>
                  </>
                )}
              </span>
            </div>

            <AnimatePresence initial={false}>
              {gpsStatus === "out_of_region" && (
                <motion.p
                  data-testid="out-of-region-notice"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={STATE_TRANSITION}
                  className="mt-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
                >
                  GPS terdeteksi di luar Makassar, Maros, & Gowa. Lokasi otomatis dialihkan ke pilihan kecamatan.
                </motion.p>
              )}
            </AnimatePresence>

            {/* Dropdowns only shown when manual mode is active */}
            <AnimatePresence initial={false}>
              {locationMode === "manual" && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={STATE_TRANSITION}
                  className="mt-3 grid grid-cols-2 gap-2.5"
                >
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
                      onChange={(e) =>
                        handleCityChange(e.target.value as CityName)
                      }
                      className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-base font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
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
                      className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-base font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
                    >
                      {districtOptions.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Card 3: Notes + Quick Chips + Compact Optional Photo */}
          <section className="surface-card space-y-3 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-extrabold text-[#047857] tabular-nums">
                  3
                </span>
                <label
                  htmlFor="req-notes"
                  className="font-heading text-sm font-bold text-[#0F172A] sm:text-base"
                >
                  Catatan Kebutuhan
                </label>
              </div>
              <span className="text-xs text-[#64748B] tabular-nums">
                {notes.length}/500
              </span>
            </div>

            {/* 1-Tap Quick Fill Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {CATEGORY_QUICK_NOTES[selectedCategory].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => applyQuickNote(chip)}
                  className="min-h-[34px] shrink-0 rounded-full border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5] active:bg-[#D1FAE5]"
                >
                  + {chip}
                </button>
              ))}
            </div>

            <textarea
              id="req-notes"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jelaskan keluhan & patokan lokasi (mis. Cuci 2 AC kamar, pagar abu-abu di Jl. Pengayoman)..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
            />

            {/* Compact Optional Photo Attachment */}
            <input
              id="req-photo"
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoInputChange}
              className="sr-only"
            />

            {processingPhoto ? (
              <div className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] px-3.5 py-2 text-xs font-semibold text-[#047857]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Menyiapkan foto...
              </div>
            ) : photo ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#D1FAE5] bg-[#F8FAFC] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.dataUrl}
                  alt={`Preview lampiran foto: ${photo.fileName}`}
                  className="h-14 w-16 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#0F172A]">
                    {photo.fileName}
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    Siap kirim • {photo.sizeLabel}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    aria-label="Ganti foto"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#ECFDF5]"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    aria-label="Hapus foto"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-2.5 text-xs font-semibold text-[#B91C1C]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handlePhotoFile(e.dataTransfer.files?.[0]);
                }}
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-colors hover:border-[#047857] hover:bg-[#ECFDF5]/40 active:bg-[#ECFDF5]"
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#0F172A]">
                      Lampirkan Foto Kondisi
                    </span>
                    <span className="block text-xs text-[#64748B]">
                      Opsional • JPG, PNG, WEBP (maks. 5 MB)
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#047857] shadow-2xs">
                  Pilih
                </span>
              </button>
            )}

            <AnimatePresence initial={false}>
              {photoError && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={STATE_TRANSITION}
                  className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{photoError}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <AnimatePresence initial={false}>
            {errorMsg && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={STATE_TRANSITION}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C] sm:flex-row sm:items-center"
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
                    Lihat Pesanan Aktif
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile / Tablet Primary Submit Button (hidden on Desktop where Sticky Sidebar hosts it) */}
          <div className="lg:hidden">
            <motion.button
              type="submit"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_TACTILE}
              disabled={submitting || processingPhoto || !isOnline}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#047857] px-5 py-3.5 text-base font-bold text-white shadow-md shadow-[#047857]/20 transition-colors hover:bg-[#065F46] active:bg-[#05684C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Mencari Penyedia Jasa...
                </>
              ) : !user ? (
                <>
                  <Search className="h-5 w-5" />
                  Masuk & Pesan Jasa
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" />
                  Pesan Jasa
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* RIGHT STICKY ORDER SUMMARY SIDEBAR (Laptop / Desktop >= 1024px) */}
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:col-span-4 lg:block">
          <section className="surface-card rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Ringkasan Pesanan
            </p>

            <div className="mt-3.5 flex items-center gap-3 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A7F3D0] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeCatMeta.icon_url}
                  alt=""
                  className="h-5 w-5"
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-[#0F172A]">
                  {activeCatMeta.name}
                </p>
                <p className="truncate text-xs text-[#065F46]">
                  {activeCatMeta.shortDesc}
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 border-y border-[#E2E8F0] py-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <dt className="font-medium text-[#64748B]">Lokasi</dt>
                <dd className="max-w-[65%] truncate text-right font-bold text-[#0F172A]">
                  {shortLocationLabel}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[#64748B]">Catatan</dt>
                <dd
                  className={`inline-flex items-center gap-1 font-bold ${
                    notesReady ? "text-[#047857]" : "text-[#64748B]"
                  }`}
                >
                  {notesReady ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Siap dikirim
                    </>
                  ) : (
                    "Belum diisi"
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[#64748B]">Foto Kondisi</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {photo ? `Terlampir (${photo.sizeLabel})` : "Opsional"}
                </dd>
              </div>
            </dl>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_TACTILE}
              disabled={submitting || processingPhoto || !isOnline}
              className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mencari Penyedia Jasa...
                </>
              ) : !user ? (
                <>
                  <Search className="h-4 w-4" />
                  Masuk & Pesan Jasa
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Pesan Jasa
                </>
              )}
            </motion.button>
          </section>

          {/* Operational Trust Card */}
          <section className="surface-card rounded-2xl p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Standar Layanan Beresmi
            </p>
            <ul className="mt-3 space-y-2.5 text-xs text-[#475569]">
              <li className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                <span>Setiap mitra melewati proses verifikasi Admin sebelum aktif.</span>
              </li>
              <li className="flex items-start gap-2">
                <MessageSquare
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                <span>Sepakati jadwal & estimasi biaya langsung melalui In-App Chat.</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                <span>Melayani area Kota Makassar, Maros, dan Kabupaten Gowa.</span>
              </li>
            </ul>
          </section>

          {!user && (
            <Link
              href="/register?role=provider"
              className="surface-card-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-bold text-[#0F172A]">
                    Punya Keahlian Jasa?
                  </span>
                  <span className="block text-xs text-[#475569]">
                    Daftar jadi Mitra Beresmi
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#047857]"
                aria-hidden="true"
              />
            </Link>
          )}
        </aside>
      </form>

      {/* Mobile-Only Compact Partner CTA Card */}
      {!user && (
        <Link
          href="/register?role=provider"
          className="surface-card-interactive flex min-h-[60px] items-center justify-between gap-3 rounded-2xl p-4 lg:hidden"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold text-[#0F172A]">
                Punya Keahlian Jasa?
              </span>
              <span className="block text-xs text-[#475569]">
                Daftar jadi Mitra Beresmi dan terima order terdekat
              </span>
            </span>
          </span>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-[#047857]"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}
