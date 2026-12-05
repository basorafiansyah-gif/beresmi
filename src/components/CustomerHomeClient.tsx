"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT_EXPO, SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Radio,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { CATEGORY_LIST, type ServiceCategory } from "@/lib/categories";
import { calculateHaversineKm, formatDistanceKm } from "@/lib/geo";
import {
  CITIES,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
  getDistrictCoords,
  getDistrictsForCity,
  type CityName,
} from "@/lib/locations";
import type { PublicProviderPreview, ServiceRequestStatus } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";
import { AvailabilityBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";

interface CustomerHomeClientProps {
  activeRequest: { id: string; status: ServiceRequestStatus } | null;
  publicProviders?: PublicProviderPreview[];
  completedCount?: number;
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

const TRUST_ITEMS = [
  {
    id: "dispatch-60s",
    icon: Clock,
    title: "Respon 60 Detik",
    tag: "3 Kandidat Otomatis",
    summary:
      "Permintaan dilempar ke hingga 3 mitra terdekat secara bergiliran (60 detik/kandidat, total maks 3 menit).",
  },
  {
    id: "transparent",
    icon: Banknote,
    title: "Tanpa Komisi App",
    tag: "Bayar Langsung",
    summary:
      "Estimasi tarif terbuka sejak awal. Pembayaran disepakati langsung dengan penyedia jasa di luar aplikasi.",
  },
  {
    id: "direct-chat",
    icon: ShieldCheck,
    title: "Chat & Peta Live",
    tag: "Koordinasi Aman",
    summary:
      "Begitu mitra menerima, Anda otomatis masuk ke In-App Chat lengkap dengan titik OpenStreetMap & rating ulasan.",
  },
] as const;

export function CustomerHomeClient({
  activeRequest,
  publicProviders = [],
  completedCount = 0,
}: CustomerHomeClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const defaultCoords = getDistrictCoords(DEFAULT_CITY, DEFAULT_DISTRICT);

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>(
    CATEGORY_LIST[1].name
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTrustId, setActiveTrustId] =
    useState<(typeof TRUST_ITEMS)[number]["id"]>("dispatch-60s");
  const [showAllCategoryProviders, setShowAllCategoryProviders] =
    useState(false);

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
  const [quickSelectNotice, setQuickSelectNotice] = useState<string | null>(
    null
  );

  const notesRef = useRef<HTMLTextAreaElement | null>(null);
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

  const onlineProvidersCount = useMemo(
    () => publicProviders.filter((p) => p.is_available).length,
    [publicProviders]
  );

  const avgPlatformRating = useMemo(() => {
    const rated = publicProviders.filter((p) => p.review_count > 0);
    if (rated.length === 0) return 4.9;
    const totalScore = rated.reduce(
      (sum, p) => sum + p.rating_avg * p.review_count,
      0
    );
    const totalReviews = rated.reduce((sum, p) => sum + p.review_count, 0);
    return totalReviews > 0 ? totalScore / totalReviews : 4.9;
  }, [publicProviders]);

  const nearestProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const withDistance = publicProviders.map((prov) => ({
      ...prov,
      distanceKm: calculateHaversineKm(lat, lng, prov.latitude, prov.longitude),
    }));

    const filtered = withDistance.filter((prov) => {
      if (q) {
        return (
          prov.business_name.toLowerCase().includes(q) ||
          prov.category.toLowerCase().includes(q) ||
          prov.description.toLowerCase().includes(q) ||
          prov.district.toLowerCase().includes(q) ||
          prov.city.toLowerCase().includes(q)
        );
      }
      if (!showAllCategoryProviders) {
        return prov.category === selectedCategory;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (a.is_available !== b.is_available) {
        return a.is_available ? -1 : 1;
      }
      if (Math.abs(a.distanceKm - b.distanceKm) > 0.05) {
        return a.distanceKm - b.distanceKm;
      }
      return b.rating_avg - a.rating_avg;
    });

    return filtered.slice(0, 4);
  }, [
    publicProviders,
    lat,
    lng,
    searchQuery,
    selectedCategory,
    showAllCategoryProviders,
  ]);

  function handleQuickFilterSelect(item: QuickFilterItem) {
    setSelectedCategory(item.category);
    setShowAllCategoryProviders(false);
    setSearchQuery("");
    if (!notes.trim()) {
      setNotes(item.sampleNote);
    }
    setQuickSelectNotice(`Kategori ${item.category} aktif. Silakan cek detail & kirim pencarian.`);
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleQuickPickCategoryFromCard(category: ServiceCategory, providerName: string) {
    setSelectedCategory(category);
    setShowAllCategoryProviders(false);
    setQuickSelectNotice(
      `Siap mencari di kategori ${category} (termasuk sekitar ${providerName}).`
    );
    notesRef.current?.focus();
    notesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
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
      setShowAllCategoryProviders(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setConflictRequestId(null);

    if (!isOnline) {
      setErrorMsg(
        "Koneksi internet terputus. Aktifkan internet untuk mencari penyedia jasa."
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
  const activeTrustItem =
    TRUST_ITEMS.find((t) => t.id === activeTrustId) ?? TRUST_ITEMS[0];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Active Request Resume Banner */}
      {activeRequest && (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white">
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
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            Lanjutkan Sekarang
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Top Interactive Location & Search Bar */}
      <section
        aria-label="Kontrol lokasi cepat dan pencarian layanan"
        className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5"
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
            className="group inline-flex min-h-[44px] items-center gap-2.5 self-start rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2 text-left transition-colors hover:bg-[#D1FAE5]/60"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-white">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
                Wilayah Pencarian Aktif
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

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#047857] tabular-nums">
              <span className="relative flex h-2 w-2">
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 2.3], opacity: [0.75, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                  className="absolute inline-flex h-full w-full rounded-full bg-[#10B981]"
                />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#047857]" />
              </span>
              {onlineProvidersCount > 0
                ? `${onlineProvidersCount} Mitra Online Siap`
                : "Siap Dispatch Real-Time"}
            </span>
          </div>
        </div>

        {/* Responsive Search Input + Quick Filter Pills */}
        <div className="mt-3.5 space-y-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari keluhan atau jasa cepat (mis. cuci AC, pipa bocor, vermak, motor mogok)..."
              aria-label="Cari layanan cepat atau teknisi"
              className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-10 pr-10 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus kata pencarian"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
              Cepat:
            </span>
            {QUICK_FILTERS.map((item) => {
              const isSelected = selectedCategory === item.category && !showAllCategoryProviders;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_TACTILE}
                  onClick={() => handleQuickFilterSelect(item)}
                  className={`relative inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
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
      </section>

      {/* Modern Interactive Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 20, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: EASE_OUT_EXPO }}
        whileHover={{ y: -2 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#047857] via-[#05684C] to-[#065F46] p-5 text-white shadow-lg shadow-[#047857]/15 sm:p-8"
      >
        {/* Ambient Decorative Glows */}
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.14, 1], opacity: [0.14, 0.24, 0.14] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#34D399]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-[#EA580C]/20 blur-2xl"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 2.3], opacity: [0.8, 0] }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                    className="absolute inline-flex h-full w-full rounded-full bg-[#F59E0B]"
                  />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F59E0B]" />
                </span>
                Dispatch Real-Time • 3 Kandidat × 60 Detik
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-1 text-[11px] font-bold text-white">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                ★ {avgPlatformRating.toFixed(1)} Rating Mitra
              </span>
            </div>

            <h1 className="mt-3.5 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Panggil Tukang & Teknisi Terdekat di Makassar, Maros, dan Gowa
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-white/85 sm:text-base">
              Pilih kategori jasa, tentukan titik lokasi, lalu sistem menghubungkan Anda otomatis ke mitra terdekat yang Online dalam hitungan detik.
            </p>

            {/* Primary & Secondary Quick CTAs */}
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
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#047857] shadow-sm transition-colors hover:bg-[#ECFDF5]"
              >
                <Zap className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                Mulai Panggil Terdekat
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
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Atur Lokasi & Detail
              </motion.button>
            </div>
          </div>

          {/* Concise Live Flow / Social Proof Mini-Card */}
          <div className="grid shrink-0 grid-cols-3 gap-2.5 sm:gap-3 lg:w-[320px] lg:grid-cols-1">
            {[
              {
                icon: Search,
                title: "1. Pilih Jasa",
                desc: "6 kategori lokal baku",
              },
              {
                icon: Radio,
                title: "2. Dicocokkan",
                desc: "3 mitra × 60 detik",
              },
              {
                icon: MessageSquare,
                title: "3. Chat Langsung",
                desc:
                  completedCount > 0
                    ? `${completedCount}+ order selesai`
                    : "Sepakati di luar app",
              },
            ].map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.35,
                  ease: EASE_OUT_EXPO,
                  delay: 0.16 + i * 0.08,
                }}
                className="flex flex-col items-start gap-2 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm lg:flex-row lg:items-center lg:gap-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#047857]">
                  <step.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white sm:text-sm">
                    {step.title}
                  </p>
                  <p className="text-[11px] text-white/80">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Provider quick entry hint if logged in as provider */}
        {user?.role === "provider" && (
          <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E]">
            <span className="font-semibold">
              Anda masuk sebagai Penyedia Jasa ({user.full_name}).
            </span>
            <Link
              href={
                user.has_provider_profile
                  ? "/provider/dashboard"
                  : "/onboarding/provider"
              }
              className="font-bold text-[#B45309] underline"
            >
              Buka Dashboard Mitra →
            </Link>
          </div>
        )}
      </motion.section>

      {/* Interactive Trust / Value Strip */}
      <section
        aria-label="Keunggulan layanan Beresmi"
        className="rounded-2xl border border-[#D1FAE5] bg-[#FBFDFC] p-3 shadow-sm sm:p-4"
      >
        <div className="grid grid-cols-3 gap-2">
          {TRUST_ITEMS.map((item) => {
            const active = activeTrustId === item.id;
            const Icon = item.icon;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onMouseEnter={() => setActiveTrustId(item.id)}
                onClick={() => setActiveTrustId(item.id)}
                className={`relative flex min-h-[56px] flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors sm:flex-row sm:items-center sm:gap-3 sm:px-3.5 sm:py-2.5 ${
                  active
                    ? "border-[#047857] text-[#047857]"
                    : "border-transparent bg-white/80 text-[#475569] hover:border-[#D1FAE5] hover:bg-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="trust-pill-indicator"
                    transition={SPRING_TACTILE}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[11px] bg-[#ECFDF5]"
                  />
                )}
                <span
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? "bg-[#047857] text-white"
                      : "bg-[#F1F5F9] text-[#475569]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="relative z-10 min-w-0">
                  <span className="block text-xs font-bold text-[#0F172A] sm:text-sm">
                    {item.title}
                  </span>
                  <span className="hidden text-[11px] font-medium text-[#64748B] sm:block">
                    {item.tag}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTrustItem.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-white px-3.5 py-2.5 text-xs text-[#475569]"
          >
            <span className="rounded-full bg-[#FFEDD5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#C2410C]">
              {activeTrustItem.tag}
            </span>
            <span>{activeTrustItem.summary}</span>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Main Dispatch Form */}
      <motion.form
        id="dispatch-form"
        ref={formSectionRef}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...STATE_TRANSITION, delay: 0.05 }}
        onSubmit={handleSubmit}
        className="scroll-mt-24 space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6"
      >
        {/* Step 1: 6 Categories */}
        <div id="kategori-jasa" className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                1. Pilih Kategori Jasa
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Tepat 6 kategori layanan lokal tersedia untuk dispatch instan.
              </p>
            </div>
            <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#047857]">
              Terpilih: {selectedCategory}
            </span>
          </div>

          <div
            className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3"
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
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ ...SPRING_TACTILE, delay: index * 0.03 }}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setShowAllCategoryProviders(false);
                    setQuickSelectNotice(null);
                  }}
                  className={`relative flex min-h-[96px] flex-col items-start gap-2.5 overflow-hidden rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 sm:min-h-[88px] sm:flex-row sm:gap-3 sm:p-4 ${
                    active
                      ? "border-[#047857] text-[#0F172A] shadow-sm shadow-[#047857]/10"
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
                        ? "border-[#A7F3D0] bg-white shadow-xs"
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
                      className={`mt-0.5 line-clamp-2 block text-[11px] leading-relaxed sm:text-xs ${
                        active ? "text-[#065F46]" : "text-[#64748B]"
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

        {/* Interactive Nearest Providers Recommendations */}
        {publicProviders.length > 0 && (
          <div className="border-t border-[#E2E8F0] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-sm font-bold text-[#0F172A]">
                  Mitra Terdekat {searchQuery.trim() ? `untuk "${searchQuery.trim()}"` : `• ${showAllCategoryProviders ? "Semua Kategori" : selectedCategory}`}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Jarak dihitung langsung dari titik Anda; dispatch tetap memilih otomatis 3 kandidat Online terdekat.
                </p>
              </div>
              {!searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setShowAllCategoryProviders((prev) => !prev)}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#475569] transition-colors hover:border-[#D1FAE5] hover:bg-[#ECFDF5] hover:text-[#047857]"
                >
                  {showAllCategoryProviders
                    ? `Filter: ${selectedCategory}`
                    : "Lihat Semua Kategori"}
                </button>
              )}
            </div>

            {nearestProviders.length === 0 ? (
              <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                Belum ada pratinjau mitra pada filter ini — Anda tetap dapat mencoba pencarian real-time di bawah.
              </div>
            ) : (
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {nearestProviders.map((prov) => (
                  <motion.div
                    key={prov.id}
                    whileHover={{ y: -3 }}
                    transition={SPRING_TACTILE}
                    className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#FBFDFC] p-3.5 transition-shadow hover:border-[#D1FAE5] hover:shadow-md hover:shadow-[#047857]/5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                          {prov.category}
                        </span>
                        <AvailabilityBadge isAvailable={prov.is_available} />
                      </div>
                      <h4 className="font-heading text-sm font-bold text-[#0F172A]">
                        {prov.business_name}
                      </h4>
                      <p className="line-clamp-1 text-xs text-[#475569]">
                        {prov.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0]/80 pt-2.5 text-xs">
                      <div className="flex items-center gap-2.5 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold text-[#047857]">
                          <Navigation className="h-3 w-3" aria-hidden="true" />
                          {formatDistanceKm(prov.distanceKm)}
                        </span>
                        <StarDisplay
                          rating={prov.rating_avg}
                          count={prov.review_count}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPickCategoryFromCard(
                            prov.category,
                            prov.business_name
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857] transition-colors hover:bg-[#047857] hover:text-white"
                      >
                        Pesan Ini
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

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
                Digunakan untuk mencari penyedia jasa terdekat via rumus Haversine.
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
                className="mt-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#B45309]"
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
          {quickSelectNotice && (
            <p className="mb-2 rounded-lg border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#047857]">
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

        <AnimatePresence initial={false}>
          {errorMsg && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={STATE_TRANSITION}
              className="flex flex-col justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626] sm:flex-row sm:items-center"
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
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-base font-bold text-white shadow-md shadow-[#047857]/20 transition-colors hover:bg-[#065F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 disabled:opacity-60"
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
