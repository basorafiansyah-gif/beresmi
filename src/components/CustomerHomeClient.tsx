"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Trash2,
  WifiOff,
  X,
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
import type { ServiceRequestStatus } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";

interface CustomerHomeClientProps {
  activeRequest: { id: string; status: ServiceRequestStatus } | null;
}

interface QuickFilterItem {
  id: string;
  label: string;
  category: ServiceCategory;
  sampleNote: string;
}

const QUICK_FILTERS: QuickFilterItem[] = [
  {
    id: "cuci-ac",
    label: "Cuci AC & Elektronik",
    category: "Servis AC/Elektronik",
    sampleNote: "Cuci AC atau perbaikan elektronik rumah tangga.",
  },
  {
    id: "pipa-bocor",
    label: "Pipa Bocor & Pompa",
    category: "Tukang Ledeng/Pipa",
    sampleNote: "Perbaikan pipa bocor, kran, atau mesin pompa air.",
  },
  {
    id: "servis-motor",
    label: "Mogok & Ganti Oli",
    category: "Servis Motor/Mobil Panggilan",
    sampleNote: "Servis kendaraan panggilan atau kendala mogok darurat.",
  },
  {
    id: "jahit-cepat",
    label: "Jahit & Vermak",
    category: "Jasa Jahit",
    sampleNote: "Jahit pakaian, seragam, atau vermak ukuran.",
  },
  {
    id: "sedot-wc",
    label: "Sedot WC / Mampet",
    category: "Sedot WC",
    sampleNote: "Sedot septic tank atau perbaikan saluran tersumbat.",
  },
  {
    id: "renovasi",
    label: "Renovasi & Atap",
    category: "Tukang Bangunan",
    sampleNote: "Perbaikan atap bocor, dinding, keramik, atau pengecatan.",
  },
];

export function CustomerHomeClient({ activeRequest }: CustomerHomeClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const defaultCoords = getDistrictCoords(DEFAULT_CITY, DEFAULT_DISTRICT);

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>(
    CATEGORY_LIST[1].name
  );
  const [searchQuery, setSearchQuery] = useState("");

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
  const [photo, setPhoto] = useState<ProcessedOrderPhoto | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictRequestId, setConflictRequestId] = useState<string | null>(
    null
  );
  const [quickSelectNotice, setQuickSelectNotice] = useState<string | null>(
    null
  );

  const notesRef = useRef<HTMLTextAreaElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const locationSectionRef = useRef<HTMLDivElement | null>(null);
  const formSectionRef = useRef<HTMLFormElement | null>(null);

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

  function handleQuickFilterSelect(item: QuickFilterItem) {
    setSelectedCategory(item.category);
    setSearchQuery("");
    const isUsingPreviousTemplate = QUICK_FILTERS.some(
      (q) => q.sampleNote === notes
    );
    if (!notes.trim() || isUsingPreviousTemplate) {
      setNotes(item.sampleNote);
    }
    setQuickSelectNotice(
      `Kategori ${item.category} aktif. Lengkapi detail keluhan dan lampirkan foto bila perlu.`
    );
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    const trimmed = val.trim().toLowerCase();
    if (!trimmed) return;

    const matchedCategory = CATEGORY_LIST.find(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.shortDesc.toLowerCase().includes(trimmed)
    );
    if (matchedCategory) {
      setSelectedCategory(matchedCategory.name);
    }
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
      setErrorMsg("Foto masih diproses. Tunggu sebentar sebelum mengirim pesanan.");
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
  const isTemplateNote = QUICK_FILTERS.some((q) => q.sampleNote === notes);

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-5">
      {/* Active Request Resume Banner */}
      {activeRequest && (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-sm font-bold text-[#0F172A]">
                {activeRequest.status === "searching"
                  ? "Pesanan Anda sedang menunggu konfirmasi penyedia jasa"
                  : "Anda memiliki layanan aktif di ruang chat"}
              </p>
              <p className="text-xs text-[#475569]">
                {activeRequest.status === "searching"
                  ? "Buka layar tunggu untuk memantau status pesanan Anda."
                  : "Lanjutkan percakapan dan koordinasi di ruang chat."}
              </p>
            </div>
          </div>
          <Link
            href={
              activeRequest.status === "searching"
                ? `/request/${activeRequest.id}/matching`
                : `/chat/${activeRequest.id}`
            }
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            Lanjutkan Sekarang
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Operational Hero */}
      <section className="rounded-2xl bg-[#047857] p-5 text-white sm:p-7">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#065F46] px-3 py-1 text-xs font-semibold text-white">
            Layanan Jasa Lokal • Makassar, Maros & Gowa
          </span>

          <h1 className="mt-3.5 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Panggil Tukang & Teknisi Terdekat di Makassar, Maros, dan Gowa
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-white/90 sm:text-base">
            Pilih kategori layanan, tentukan titik lokasi, jelaskan keluhan Anda, dan lampirkan foto kondisi pada formulir di bawah agar penyedia jasa langsung memahami kebutuhan di lapangan.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={SPRING_TACTILE}
              onClick={() => {
                formSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
                setTimeout(() => notesRef.current?.focus(), 350);
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
            >
              Mulai Pesan Jasa
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={SPRING_TACTILE}
              onClick={() =>
                locationSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                })
              }
              className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]/80"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Atur Lokasi ({locationLabel})</span>
            </motion.button>
          </div>
        </div>

        {/* Provider quick entry hint if logged in as provider */}
        {user?.role === "provider" && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E]">
            <span className="font-semibold">
              Anda masuk sebagai Penyedia Jasa ({user.full_name}).
            </span>
            <Link
              href={
                user.has_provider_profile
                  ? "/provider/dashboard"
                  : "/onboarding/provider"
              }
              className="font-bold text-[#92400E] underline"
            >
              Buka Dashboard Mitra
            </Link>
          </div>
        )}
      </section>

      {/* Main Order Form */}
      <form
        id="dispatch-form"
        ref={formSectionRef}
        onSubmit={handleSubmit}
        className="min-w-0 scroll-mt-24 space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
      >
        {/* Unified Location Pill, Quick Category Search & Quick Filters */}
        <div
          aria-label="Kontrol lokasi cepat dan filter kategori"
          className="space-y-3 border-b border-[#E2E8F0] pb-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() =>
                locationSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                })
              }
              className="group inline-flex min-h-[44px] max-w-full items-center gap-2.5 self-start rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2 text-left transition-colors hover:bg-[#D1FAE5]/60"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-white">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[#047857]">
                  Lokasi Layanan
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-[#0F172A] sm:text-sm">
                  <span className="truncate">{locationLabel}</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-[#047857] transition-transform group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </button>

            <span className="inline-flex items-center gap-2 self-start rounded-full border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#047857] sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
              Wilayah Makassar, Maros & Gowa
            </span>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari kategori jasa (mis. cuci AC, pipa bocor, vermak, motor mogok)..."
              aria-label="Cari kategori layanan"
              className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-10 pr-10 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus kata pencarian"
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <span className="shrink-0 text-xs font-semibold text-[#64748B]">
              Cepat:
            </span>
            {QUICK_FILTERS.map((item) => {
              const isSelected = selectedCategory === item.category;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_TACTILE}
                  onClick={() => handleQuickFilterSelect(item)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#D1FAE5] hover:bg-[#F0FDF4]"
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#EA580C]"
                    />
                  )}
                  {item.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Step 1: 6 Categories */}
        <div id="kategori-jasa" className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                1. Pilih Kategori Jasa
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Pilih salah satu dari 6 kategori layanan sesuai kebutuhan Anda.
              </p>
            </div>
            <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857]">
              Terpilih: {selectedCategory}
            </span>
          </div>

          <div
            className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3"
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
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_TACTILE}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setQuickSelectNotice(null);
                  }}
                  className={`relative flex min-h-[96px] flex-col items-start gap-2.5 overflow-hidden rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 sm:min-h-[88px] sm:flex-row sm:gap-3 sm:p-4 ${
                    active
                      ? "border-[#047857] text-[#0F172A]"
                      : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#047857]/50 hover:bg-[#FBFDFC]"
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
                  <span
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors sm:h-11 sm:w-11 ${
                      active
                        ? "border-[#A7F3D0] bg-white"
                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.icon_url}
                      alt=""
                      className="h-5 w-5 sm:h-6 sm:w-6"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="relative z-10 min-w-0 flex-1 pr-5 sm:pr-0">
                    <span className="block text-xs font-extrabold leading-snug text-[#0F172A] sm:text-sm">
                      {cat.name}
                    </span>
                    <span
                      className={`mt-0.5 line-clamp-2 block text-xs leading-relaxed ${
                        active ? "text-[#065F46]" : "text-[#475569]"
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
                        className="absolute right-3 top-3 z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white sm:static sm:h-6 sm:w-6"
                      >
                        <Check
                          className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                          aria-hidden="true"
                        />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Location (GPS or Makassar/Maros/Gowa District Fallback) */}
        <div
          id="lokasi-anda"
          ref={locationSectionRef}
          className="scroll-mt-24 border-t border-[#E2E8F0] pt-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                2. Lokasi Anda
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Digunakan untuk menentukan lokasi pengerjaan di Makassar, Maros, atau Gowa.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleDetectGpsClick}
                disabled={gpsStatus === "detecting"}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  locationMode === "gps"
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                {gpsStatus === "detecting" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Crosshair className="h-4 w-4" />
                )}
                {gpsStatus === "detecting" ? "Mendeteksi GPS..." : "Pakai GPS"}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleSelectManualLocation}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  locationMode === "manual"
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Pilih Kecamatan
              </motion.button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A]">
            <MapPin className="h-4 w-4 shrink-0 text-[#047857]" />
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
                className="mt-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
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
                className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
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
                className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="req-notes"
              className="font-heading text-base font-bold text-[#0F172A]"
            >
              3. Catatan Kebutuhan
            </label>
            <div className="flex items-center gap-3">
              {isTemplateNote && (
                <button
                  type="button"
                  onClick={() => {
                    setNotes("");
                    notesRef.current?.focus();
                  }}
                  className="text-xs font-semibold text-[#047857] underline hover:text-[#065F46]"
                >
                  Kosongkan contoh
                </button>
              )}
              <span className="text-xs text-[#64748B] tabular-nums">
                {notes.length}/500
              </span>
            </div>
          </div>
          {quickSelectNotice && (
            <p className="mb-2 rounded-lg border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#065F46]">
              {quickSelectNotice}
            </p>
          )}
          <textarea
            id="req-notes"
            ref={notesRef}
            required
            minLength={5}
            maxLength={500}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Jelaskan keluhan, alamat patokan, atau detail pengerjaan (mis. Cuci 2 AC kamar, air menetes di Jl. Pengayoman)..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
          />
        </div>

        {/* Step 4: Optional Customer Condition Photo Upload & Preview */}
        <div className="border-t border-[#E2E8F0] pt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <label
                htmlFor="req-photo"
                className="font-heading text-base font-bold text-[#0F172A]"
              >
                4. Unggah Foto Kondisi (Opsional)
              </label>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Kirim foto kerusakan atau area kerja (JPG, PNG, WEBP, maksimal 5 MB).
              </p>
            </div>
            {photo && (
              <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857] tabular-nums">
                Terlampir ({photo.sizeLabel})
              </span>
            )}
          </div>

          <input
            id="req-photo"
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoInputChange}
            className="sr-only"
          />

          {processingPhoto ? (
            <div className="flex min-h-[96px] items-center justify-center gap-2 rounded-2xl border border-[#D1FAE5] bg-[#F0FDF4] p-4 text-sm font-semibold text-[#047857]">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Memeriksa dan menyiapkan foto...
            </div>
          ) : photo ? (
            <div className="overflow-hidden rounded-2xl border border-[#D1FAE5] bg-[#F8FAFC] p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white sm:w-52 sm:shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.dataUrl}
                    alt={`Preview lampiran foto: ${photo.fileName}`}
                    className="h-40 w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div>
                    <p className="truncate text-sm font-bold text-[#0F172A]">
                      {photo.fileName}
                    </p>
                    <p className="text-xs text-[#475569] tabular-nums">
                      Ukuran siap kirim: {photo.sizeLabel}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857]"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Ganti Foto
                    </button>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-2 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Hapus Foto
                    </button>
                  </div>
                </div>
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
              className="flex min-h-[96px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center transition-colors hover:border-[#047857] hover:bg-[#ECFDF5]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D1FAE5] bg-white text-[#047857]">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                Pilih atau seret foto kondisi ke sini
              </span>
              <span className="text-xs text-[#64748B]">
                Belum ada foto dipilih • Format JPG, PNG, WEBP (maks. 5 MB)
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
                className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoError}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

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

        <motion.button
          type="submit"
          whileTap={{ scale: 0.985 }}
          transition={SPRING_TACTILE}
          disabled={submitting || processingPhoto || !isOnline}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#065F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Mengirim Pesanan...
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
      </form>
    </div>
  );
}
