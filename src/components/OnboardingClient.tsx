"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Crosshair,
  FileCheck2,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import DynamicLeafletMap from "@/components/DynamicLeafletMap";
import {
  CATEGORY_LIST,
  OFFICIAL_CATEGORIES,
  type ServiceCategory,
} from "@/lib/categories";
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
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";
import type { ProviderProfile } from "@/lib/types";

type WizardStep = 1 | 2 | 3 | 4;

const WIZARD_STEPS: Array<{
  id: WizardStep;
  title: string;
  shortTitle: string;
  desc: string;
}> = [
  {
    id: 1,
    title: "Identitas & Kategori",
    shortTitle: "Identitas",
    desc: "Nama usaha, kategori jasa, dan kontak aktif",
  },
  {
    id: 2,
    title: "Detail Layanan & Tarif",
    shortTitle: "Layanan",
    desc: "Estimasi biaya, keahlian, dan jam operasional",
  },
  {
    id: 3,
    title: "Titik Lokasi Peta",
    shortTitle: "Lokasi",
    desc: "Kota, kecamatan, dan pin OpenStreetMap",
  },
  {
    id: 4,
    title: "Verifikasi & Kirim",
    shortTitle: "Verifikasi",
    desc: "Lampiran bukti keahlian dan tinjauan akhir",
  },
];

const TARIFF_PRESETS: Record<ServiceCategory, string[]> = {
  "Tukang Bangunan": [
    "Rp 150.000 - Rp 220.000 / hari",
    "Borongan sesuai survei lokasi",
  ],
  "Servis AC/Elektronik": [
    "Rp 75.000 - Rp 150.000 / unit",
    "Rp 80.000 - Rp 200.000 / kunjungan",
  ],
  "Jasa Jahit": [
    "Rp 25.000 - Rp 150.000 / potong",
    "Rp 20.000 - Rp 80.000 (vermak)",
  ],
  "Sedot WC": [
    "Rp 350.000 - Rp 550.000 / tangki",
    "Rp 300.000 - Rp 500.000 / pekerjaan",
  ],
  "Tukang Ledeng/Pipa": [
    "Rp 90.000 - Rp 220.000 / kunjungan",
    "Rp 100.000 - Rp 250.000",
  ],
  "Servis Motor/Mobil Panggilan": [
    "Rp 75.000 - Rp 180.000 + suku cadang",
    "Rp 80.000 - Rp 200.000 / panggilan",
  ],
};

export function OnboardingClient() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const defaultCoords = getDistrictCoords(DEFAULT_CITY, DEFAULT_DISTRICT);

  const [step, setStep] = useState<WizardStep>(1);
  const [maxVisitedStep, setMaxVisitedStep] = useState<WizardStep>(1);

  // Step 1
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState<ServiceCategory>(
    OFFICIAL_CATEGORIES[1]
  );
  const [phone, setPhone] = useState("");
  const [experienceYears, setExperienceYears] = useState("2");

  // Step 2
  const [priceEstimate, setPriceEstimate] = useState("");
  const [description, setDescription] = useState("");
  const [serviceAreaNote, setServiceAreaNote] = useState("");

  // Step 3
  const [city, setCity] = useState<CityName>(DEFAULT_CITY);
  const [district, setDistrict] = useState<string>(DEFAULT_DISTRICT);
  const [latitude, setLatitude] = useState<number>(defaultCoords.latitude);
  const [longitude, setLongitude] = useState<number>(defaultCoords.longitude);
  const [locatingGps, setLocatingGps] = useState(false);

  // Step 4
  const [idCardPhoto, setIdCardPhoto] = useState<ProcessedOrderPhoto | null>(
    null
  );
  const [portfolioPhoto, setPortfolioPhoto] =
    useState<ProcessedOrderPhoto | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState<
    "id_card" | "portfolio" | null
  >(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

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
    const coords = getDistrictCoords(nextCity, firstDistrict);
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
  }

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    const coords = getDistrictCoords(city, nextDistrict);
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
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
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        const inRegion =
          nextLat >= -6.0 &&
          nextLat <= -4.5 &&
          nextLng >= 119.0 &&
          nextLng <= 120.3;
        if (!inRegion) {
          setErrorMsg(
            "GPS terdeteksi di luar wilayah Makassar, Maros, atau Gowa. Silakan geser pin langsung di peta."
          );
          setLocatingGps(false);
          return;
        }
        setLatitude(nextLat);
        setLongitude(nextLng);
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

  async function handlePhotoFile(
    target: "id_card" | "portfolio",
    file: File | null | undefined
  ) {
    if (!file) return;
    setProcessingPhoto(target);
    setErrorMsg(null);
    const result = await processOrderPhotoFile(file);
    setProcessingPhoto(null);

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    if (target === "id_card") {
      setIdCardPhoto(result.photo);
    } else {
      setPortfolioPhoto(result.photo);
    }
  }

  function validateStep(current: WizardStep): string | null {
    if (current === 1) {
      if (businessName.trim().length < 3) {
        return "Nama usaha/pribadi harus diisi minimal 3 karakter.";
      }
      if (phone.trim().length < 8 || !/^[0-9+\-\s()]{8,20}$/.test(phone.trim())) {
        return "Masukkan nomor WhatsApp/telepon aktif yang valid (8–20 digit).";
      }
      const expNum = Number(experienceYears);
      if (!Number.isFinite(expNum) || expNum < 0 || expNum > 60) {
        return "Pengalaman kerja harus berupa angka 0–60 tahun.";
      }
    }
    if (current === 2) {
      if (priceEstimate.trim().length < 3) {
        return "Estimasi tarif wajib diisi agar pelanggan mendapat gambaran biaya.";
      }
      if (description.trim().length < 10) {
        return "Deskripsi layanan dan keahlian wajib diisi minimal 10 karakter.";
      }
    }
    if (current === 3) {
      if (
        latitude < -6.0 ||
        latitude > -4.5 ||
        longitude < 119.0 ||
        longitude > 120.3
      ) {
        return "Titik koordinat peta harus berada di wilayah Makassar, Maros, atau Gowa.";
      }
    }
    if (current === 4) {
      if (!agreedTerms) {
        return "Centang persetujuan komitmen layanan Beresmi sebelum mengirim pendaftaran.";
      }
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    const next = Math.min(4, step + 1) as WizardStep;
    setStep(next);
    setMaxVisitedStep((prev) => (next > prev ? next : prev));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setErrorMsg(null);
    setStep((prev) => Math.max(1, prev - 1) as WizardStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jumpToStep(target: WizardStep) {
    if (target <= maxVisitedStep || target < step) {
      setErrorMsg(null);
      setStep(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (const s of [1, 2, 3, 4] as WizardStep[]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setErrorMsg(err);
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: businessName.trim(),
          category,
          phone: phone.trim(),
          experience_years: Number(experienceYears) || 0,
          price_estimate: priceEstimate.trim(),
          description: description.trim(),
          service_area_note: serviceAreaNote.trim(),
          city,
          district,
          latitude,
          longitude,
          id_card_photo_url: idCardPhoto?.dataUrl ?? null,
          portfolio_photo_url: portfolioPhoto?.dataUrl ?? null,
        }),
      });

      const data = (await res.json()) as {
        provider?: ProviderProfile;
        error?: string;
      };

      if (!res.ok || !data.provider) {
        setErrorMsg(data.error ?? "Gagal mengirim pendaftaran penyedia jasa.");
        return;
      }

      await refreshUser();
      router.push("/provider/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm";

  const progressRatio = (step - 1) / 3;
  const activeStepMeta = WIZARD_STEPS[step - 1];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Compact Header Banner */}
      <section className="rounded-2xl bg-[#047857] bg-ops-grid p-4 text-white shadow-sm shadow-[#047857]/15 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            Pendaftaran Mitra
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white tabular-nums">
            Langkah {step} / 4
          </span>
        </div>
        <h1 className="mt-2.5 font-heading text-xl font-extrabold text-white sm:text-2xl lg:text-3xl">
          Lengkapi Profil Penyedia Jasa
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/90 sm:text-sm">
          Setelah 4 langkah selesai, Admin Beresmi akan memverifikasi data Anda sebelum akun diaktifkan untuk menerima order.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Responsive Visual Stepper (Compact Mobile Bar -> Sticky Vertical Sidebar on Laptop) */}
        <nav
          aria-label="Tahapan pendaftaran penyedia jasa"
          className="surface-card rounded-2xl p-3.5 sm:p-5 lg:sticky lg:top-24 lg:col-span-4"
        >
          {/* Mobile & Tablet Compact Progress Header */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0F172A]">
                {activeStepMeta.id}. {activeStepMeta.title}
              </span>
              <span className="font-semibold text-[#047857] tabular-nums">
                {Math.round((step / 4) * 100)}%
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              <motion.div
                style={{ transformOrigin: "left" }}
                animate={{ scaleX: step / 4 }}
                transition={SPRING_TACTILE}
                className="h-full w-full rounded-full bg-[#047857]"
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {WIZARD_STEPS.map((item) => {
                const isCurrent = step === item.id;
                const isCompleted = step > item.id;
                const isClickable = item.id <= maxVisitedStep || item.id < step;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!isClickable && !isCurrent}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => jumpToStep(item.id)}
                    className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl border px-1.5 text-xs font-bold transition-colors ${
                      isCurrent
                        ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                        : isCompleted
                          ? "border-[#D1FAE5] bg-[#F0FDF4] text-[#047857]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="tabular-nums">{item.id}</span>
                    )}
                    <span className="truncate text-[11px]">
                      {item.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Vertical Stepper Sidebar */}
          <div className="hidden lg:block">
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Tahapan Pendaftaran
              </p>
              <span className="text-xs font-extrabold text-[#047857] tabular-nums">
                {Math.round(progressRatio * 100 || 25)}%
              </span>
            </div>

            <ol className="space-y-2.5">
              {WIZARD_STEPS.map((item) => {
                const isCurrent = step === item.id;
                const isCompleted = step > item.id;
                const isClickable = item.id <= maxVisitedStep || item.id < step;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={!isClickable && !isCurrent}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => jumpToStep(item.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        isCurrent
                          ? "border-[#047857] bg-[#ECFDF5]"
                          : isCompleted
                            ? "border-[#D1FAE5] bg-[#F0FDF4] hover:border-[#047857]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] opacity-75"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                          isCompleted || isCurrent
                            ? "bg-[#047857] text-white"
                            : "border border-[#CBD5E1] bg-white text-[#64748B]"
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          item.id
                        )}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-xs font-bold ${
                            isCurrent || isCompleted
                              ? "text-[#0F172A]"
                              : "text-[#64748B]"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-[#475569]">
                          {item.desc}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
              <p className="flex items-center gap-2">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                Gratis biaya pendaftaran mitra
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                Diverifikasi langsung oleh Admin
              </p>
            </div>
          </div>
        </nav>

        {/* Main Step Card */}
        <form
          onSubmit={handleFinalSubmit}
          className="surface-card rounded-2xl p-5 sm:p-6 lg:col-span-8"
        >
        <AnimatePresence initial={false}>
          {errorMsg && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={STATE_TRANSITION}
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {/* STEP 1: Identity & Category */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={STATE_TRANSITION}
              className="space-y-5"
            >
              <div className="border-b border-[#E2E8F0] pb-4">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Langkah 1: Identitas Usaha & Kategori Jasa
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Informasi ini akan ditinjau oleh Admin dan ditampilkan ke pelanggan setelah pesanan diterima.
                </p>
              </div>

              <div>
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
                <p className="mt-1 text-xs text-[#64748B]">
                  Gunakan nama bengkel, tim tukang, atau nama profesional Anda.
                </p>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="category"
                    className="text-sm font-semibold text-[#0F172A]"
                  >
                    Kategori Jasa (Pilih 1 dari 6 Kategori Baku)
                  </label>
                  <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                    {category}
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Pilih kategori jasa"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {CATEGORY_LIST.map((cat) => {
                    const active = category === cat.name;
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setCategory(cat.name)}
                        className={`flex min-h-[74px] items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-[#047857] bg-[#ECFDF5]"
                            : "border-[#E2E8F0] bg-white hover:border-[#047857]/50 hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                            active
                              ? "border-[#A7F3D0] bg-white"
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
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-extrabold text-[#0F172A]">
                            {cat.name}
                          </span>
                          <span className="mt-0.5 line-clamp-1 block text-xs text-[#475569]">
                            {cat.shortDesc}
                          </span>
                        </span>
                        {active && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white">
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Accessible synced select for keyboard / automated form tools */}
                <select
                  id="category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ServiceCategory)
                  }
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  {OFFICIAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="phone"
                    className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
                  >
                    Nomor WhatsApp / Telepon Aktif
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                      aria-hidden="true"
                    />
                    <input
                      id="phone"
                      type="tel"
                      required
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Contoh: 0812-4100-5566"
                      className={`${inputClass} pl-10 tabular-nums`}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Digunakan oleh Admin untuk verifikasi pendaftaran bila diperlukan.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="experience_years"
                    className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
                  >
                    Pengalaman Kerja (Tahun)
                  </label>
                  <input
                    id="experience_years"
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    placeholder="Contoh: 3"
                    className={`${inputClass} tabular-nums`}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["1", "3", "5", "10"].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setExperienceYears(yr)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                          experienceYears === yr
                            ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]"
                        }`}
                      >
                        {yr === "10" ? "10+ thn" : `${yr} thn`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Service Details & Pricing */}
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={STATE_TRANSITION}
              className="space-y-5"
            >
              <div className="border-b border-[#E2E8F0] pb-4">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Langkah 2: Detail Layanan & Estimasi Tarif
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Jelaskan layanan {category} yang Anda tangani dan kisaran tarif transparan.
                </p>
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
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    Contoh cepat:
                  </span>
                  {TARIFF_PRESETS[category].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPriceEstimate(preset)}
                      className="rounded-full border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="description"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    Deskripsi Layanan & Keahlian
                  </label>
                  <span className="text-xs text-[#64748B] tabular-nums">
                    {description.length}/1000
                  </span>
                </div>
                <textarea
                  id="description"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan jenis pekerjaan yang Anda kuasai, peralatan yang dimiliki, serta garansi pengerjaan jika ada."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="service_area_note"
                  className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
                >
                  Jam Operasional & Cakupan Wilayah (Opsional)
                </label>
                <input
                  id="service_area_note"
                  type="text"
                  maxLength={300}
                  value={serviceAreaNote}
                  onChange={(e) => setServiceAreaNote(e.target.value)}
                  placeholder="Contoh: Senin–Minggu 08:00–20:00 WITA, siap panggilan area Panakkukang & Rappocini"
                  className={inputClass}
                />
              </div>
            </motion.div>
          )}

          {/* STEP 3: Location & Map */}
          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={STATE_TRANSITION}
              className="space-y-5"
            >
              <div className="border-b border-[#E2E8F0] pb-4">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Langkah 3: Titik Lokasi Usaha (OpenStreetMap)
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Titik koordinat digunakan untuk menghitung jarak terdekat saat order masuk.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                      Pin Lokasi Pangkalan / Usaha
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Klik atau geser pin di peta agar lokasi Anda akurat.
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
                  heightClass="h-[240px] sm:h-[320px]"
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
                    OpenStreetMap & Leaflet
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Verification Docs & Final Review */}
          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={STATE_TRANSITION}
              className="space-y-5"
            >
              <div className="border-b border-[#E2E8F0] pb-4">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Langkah 4: Dokumen Verifikasi & Tinjauan Akhir
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Unggah foto pendukung untuk mempercepat persetujuan Admin, lalu periksa kembali data Anda sebelum dikirim.
                </p>
              </div>

              {/* Verification Photo Uploads */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Foto Identitas / Kartu Usaha
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-[#64748B]">
                      Opsional
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Membantu Admin memverifikasi identitas penyedia jasa (JPG, PNG, WEBP, maks. 5 MB).
                  </p>
                  <input
                    ref={idCardInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      void handlePhotoFile("id_card", e.target.files?.[0])
                    }
                  />

                  {processingPhoto === "id_card" ? (
                    <div className="mt-3 flex min-h-[112px] items-center justify-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] text-xs font-semibold text-[#047857]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memproses foto...
                    </div>
                  ) : idCardPhoto ? (
                    <div className="mt-3 space-y-2.5">
                      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={idCardPhoto.dataUrl}
                          alt="Preview foto identitas"
                          className="h-36 w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] tabular-nums">
                        <span className="truncate">{idCardPhoto.fileName}</span>
                        <span className="shrink-0 font-semibold text-[#047857]">
                          {idCardPhoto.sizeLabel}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => idCardInputRef.current?.click()}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] hover:bg-[#ECFDF5]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Ganti
                        </button>
                        <button
                          type="button"
                          onClick={() => setIdCardPhoto(null)}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 text-xs font-bold text-[#B91C1C]"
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
                      className="mt-3 flex min-h-[112px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-4 text-center transition-colors hover:border-[#047857] hover:bg-[#ECFDF5]/40"
                    >
                      <ImagePlus
                        className="h-5 w-5 text-[#047857]"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-[#0F172A]">
                        Unggah Foto Identitas
                      </span>
                      <span className="text-xs text-[#64748B]">
                        Klik untuk memilih file
                      </span>
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Foto Peralatan / Hasil Kerja
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-[#64748B]">
                      Opsional
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Bukti peralatan kerja atau contoh proyek agar verifikasi lebih cepat disetujui.
                  </p>
                  <input
                    ref={portfolioInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      void handlePhotoFile("portfolio", e.target.files?.[0])
                    }
                  />

                  {processingPhoto === "portfolio" ? (
                    <div className="mt-3 flex min-h-[112px] items-center justify-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] text-xs font-semibold text-[#047857]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memproses foto...
                    </div>
                  ) : portfolioPhoto ? (
                    <div className="mt-3 space-y-2.5">
                      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={portfolioPhoto.dataUrl}
                          alt="Preview foto peralatan atau hasil kerja"
                          className="h-36 w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] tabular-nums">
                        <span className="truncate">
                          {portfolioPhoto.fileName}
                        </span>
                        <span className="shrink-0 font-semibold text-[#047857]">
                          {portfolioPhoto.sizeLabel}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => portfolioInputRef.current?.click()}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] hover:bg-[#ECFDF5]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Ganti
                        </button>
                        <button
                          type="button"
                          onClick={() => setPortfolioPhoto(null)}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 text-xs font-bold text-[#B91C1C]"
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
                      className="mt-3 flex min-h-[112px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-4 text-center transition-colors hover:border-[#047857] hover:bg-[#ECFDF5]/40"
                    >
                      <ImagePlus
                        className="h-5 w-5 text-[#047857]"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-[#0F172A]">
                        Unggah Foto Peralatan / Portofolio
                      </span>
                      <span className="text-xs text-[#64748B]">
                        Klik untuk memilih file
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Final Review Summary */}
              <div className="rounded-2xl border border-[#D1FAE5] bg-[#F0FDF4]/60 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#047857]">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Ringkasan Data Pendaftaran
                </div>

                <dl className="mt-3 divide-y divide-[#D1FAE5] text-xs">
                  <div className="flex items-start justify-between gap-3 py-2.5">
                    <div>
                      <dt className="font-semibold text-[#64748B]">
                        Identitas & Kategori
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-[#0F172A]">
                        {businessName}
                      </dd>
                      <dd className="mt-0.5 text-[#475569] tabular-nums">
                        {category} • Pemilik: {user?.full_name ?? "-"} • WA:{" "}
                        {phone} • Pengalaman: {experienceYears || 0} tahun
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#D1FAE5] bg-white px-2.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <dt className="font-semibold text-[#64748B]">
                        Layanan & Tarif
                      </dt>
                      <dd className="mt-0.5 font-bold text-[#0F172A] tabular-nums">
                        {priceEstimate}
                      </dd>
                      <dd className="mt-0.5 text-[#475569]">{description}</dd>
                      {serviceAreaNote && (
                        <dd className="mt-0.5 text-[#64748B]">
                          Area/Jam: {serviceAreaNote}
                        </dd>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#D1FAE5] bg-white px-2.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-3 py-2.5">
                    <div>
                      <dt className="font-semibold text-[#64748B]">
                        Lokasi Usaha
                      </dt>
                      <dd className="mt-0.5 font-bold text-[#0F172A]">
                        Kec. {district}, {city}
                      </dd>
                      <dd className="mt-0.5 text-[#64748B] tabular-nums">
                        Koordinat: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#D1FAE5] bg-white px-2.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                  </div>
                </dl>
              </div>

              {/* Admin Approval Notice */}
              <div className="flex items-start gap-3 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3.5 text-xs text-[#C2410C]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <p>
                  <strong>Alur Persetujuan Admin:</strong> Setelah dikirim, status profil Anda menjadi{" "}
                  <strong>Menunggu Verifikasi</strong>. Begitu Admin Beresmi menyetujui pendaftaran Anda, akun otomatis aktif dan siap menerima order.
                </p>
              </div>

              {/* Terms Checkbox */}
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition-colors hover:border-[#047857]/50">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] accent-[#047857]"
                />
                <span className="text-xs leading-relaxed text-[#0F172A]">
                  Saya menyatakan bahwa seluruh data usaha, tarif, dan lokasi yang diisi adalah benar serta bersedia mematuhi standar pelayanan dan etika mitra Beresmi.
                </span>
              </label>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Wizard Navigation Footer */}
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={goBack}
              disabled={submitting}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Langkah Sebelumnya
            </button>
          ) : (
            <div className="hidden items-center gap-2 text-xs text-[#64748B] sm:flex">
              <FileCheck2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span>Data disimpan aman untuk ditinjau Admin Beresmi</span>
            </div>
          )}

          {step < 4 ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_TACTILE}
              onClick={goNext}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
            >
              Lanjut ke Langkah {step + 1}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          ) : (
            <motion.button
              type="submit"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_TACTILE}
              disabled={submitting || processingPhoto !== null}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim Pendaftaran...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Kirim Pendaftaran untuk Verifikasi
                </>
              )}
            </motion.button>
          )}
        </div>
      </form>
      </div>

      {/* Bottom Step Guide Hint (Mobile only, desktop shows it in sidebar) */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#64748B] lg:hidden">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
          Gratis biaya pendaftaran
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
          Diverifikasi langsung oleh Admin Beresmi
        </span>
      </div>
    </div>
  );
}
