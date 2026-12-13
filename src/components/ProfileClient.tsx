"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { AccountStatusBadge, AvailabilityBadge } from "@/components/StatusBadge";
import {
  CITIES,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
  getDistrictsForCity,
  type CityName,
} from "@/lib/locations";
import {
  addSavedAddress,
  loadSavedAddresses,
  removeSavedAddress,
  type SavedAddress,
} from "@/lib/saved-addresses";
import { isAdminRole, type ProviderStatus, type PublicUser } from "@/lib/types";
import { STATE_TRANSITION } from "@/lib/motion";

const LABEL_PRESETS = ["Rumah", "Kantor", "Kos", "Toko"];

const FAQ_ITEMS = [
  {
    q: "Wilayah mana saja yang dilayani Beresmi?",
    a: "Saat ini Beresmi melayani wilayah Kota Makassar, Kabupaten Maros, dan Kabupaten Gowa untuk 6 kategori jasa baku.",
  },
  {
    q: "Bagaimana cara memesan layanan di Beresmi?",
    a: "Buka tab Beranda, pilih kategori layanan, tentukan lokasi (GPS, Kecamatan, atau Alamat Tersimpan), tuliskan kebutuhan Anda, lalu tekan Pesan Jasa. Begitu mitra menerima, ruang chat langsung terbuka.",
  },
  {
    q: "Bagaimana proses pendaftaran penyedia jasa?",
    a: "Pilih Daftar sebagai Penyedia Jasa, lengkapi 4 langkah profil usaha dan titik lokasi peta, lalu tunggu verifikasi Admin Beresmi sebelum akun diaktifkan untuk menerima order.",
  },
  {
    q: "Apakah biaya layanan disepakati di aplikasi?",
    a: "Ya, gunakan ruang In-App Chat bersama mitra untuk menyepakati jam kedatangan, alamat detail, serta estimasi tarif sebelum pengerjaan dimulai.",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getRoleLabel(role: PublicUser["role"]): string {
  if (isAdminRole(role)) return "Admin Beresmi";
  if (role === "provider") return "Mitra Penyedia Jasa";
  return "Customer";
}

interface ProfileClientProps {
  initialUser: PublicUser | null;
  adminSummary?: {
    pendingProviders: number;
    activeProviders: number;
    unresolvedReports: number;
  } | null;
  providerSummary?: {
    business_name: string;
    category: string;
    city: string;
    district: string;
    status: ProviderStatus;
    is_available: boolean;
  } | null;
}

export function ProfileClient({
  initialUser,
  adminSummary = null,
  providerSummary = null,
}: ProfileClientProps) {
  const { user: ctxUser, setUser, logout, loggingOut } = useAuth();
  const user = ctxUser ?? initialUser;

  // Name update state
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  // Password update state
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  // Saved addresses state (Customer only)
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Rumah");
  const [addrCity, setAddrCity] = useState<CityName>(DEFAULT_CITY);
  const [addrDistrict, setAddrDistrict] = useState<string>(DEFAULT_DISTRICT);
  const [addrDetail, setAddrDetail] = useState("");
  const [addrError, setAddrError] = useState<string | null>(null);
  const [addrFeedback, setAddrFeedback] = useState<string | null>(null);

  // FAQ accordion state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const isCustomer = user?.role === "customer";

  useEffect(() => {
    const t = setTimeout(() => {
      setAddresses(
        user?.id && user.role === "customer"
          ? loadSavedAddresses(user.id)
          : []
      );
    }, 0);
    return () => clearTimeout(t);
  }, [user?.id, user?.role]);

  const districtOptions = getDistrictsForCity(addrCity);

  function handleCityChange(nextCity: CityName) {
    setAddrCity(nextCity);
    const districts = getDistrictsForCity(nextCity);
    setAddrDistrict(districts[0]?.name ?? DEFAULT_DISTRICT);
  }

  function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !isCustomer) return;
    setAddrError(null);
    setAddrFeedback(null);
    const res = addSavedAddress(user.id, {
      label: addrLabel,
      city: addrCity,
      district: addrDistrict,
      detail: addrDetail,
    });
    if (!res.ok) {
      setAddrError(res.error);
      return;
    }
    setAddresses(res.addresses);
    setAddrDetail("");
    setShowAddressForm(false);
    setAddrFeedback(
      `Alamat "${addrLabel.trim()}" tersimpan dan siap dipilih 1-tap di Beranda.`
    );
  }

  function handleDeleteAddress(id: string) {
    if (!user || !isCustomer) return;
    setAddrError(null);
    setAddrFeedback(null);
    setAddresses(removeSavedAddress(user.id, id));
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setNameError(null);
    setNameFeedback(null);
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setNameError("Nama lengkap minimal 2 karakter.");
      return;
    }

    setSavingName(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: trimmed }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setNameError(data.error ?? "Gagal memperbarui nama.");
        return;
      }
      setUser(data.user);
      setFullName(data.user.full_name);
      setNameFeedback(data.message ?? "Nama profil berhasil diperbarui.");
    } catch {
      setNameError("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdError(null);
    setPwdFeedback(null);

    if (newPassword.length < 8) {
      setPwdError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setPwdError(data.error ?? "Gagal mengubah kata sandi.");
        return;
      }
      if (data.user) setUser(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdFeedback(data.message ?? "Kata sandi berhasil diperbarui.");
    } catch {
      setPwdError("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setSavingPassword(false);
    }
  }

  const inputClass =
    "min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm";

  // GUEST VIEW (1-col mobile, 2-col desktop)
  if (!user) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <section className="rounded-2xl bg-[#047857] bg-ops-grid p-5 text-white shadow-sm shadow-[#047857]/15 sm:p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                <MapPin
                  className="h-3.5 w-3.5 text-[#A7F3D0]"
                  aria-hidden="true"
                />
                Makassar • Maros • Gowa
              </span>
              <h1 className="mt-3 font-heading text-2xl font-extrabold text-white">
                Akun Beresmi Anda
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-white/90">
                Masuk untuk memesan jasa lebih cepat, menyimpan alamat favorit, memantau ruang chat, dan melihat riwayat pesanan.
              </p>
            </section>

            <section className="surface-card space-y-3 rounded-2xl p-5">
              <Link
                href="/login"
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#047857] px-5 py-3 text-base font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46] sm:text-sm"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Masuk ke Akun
              </Link>

              <Link
                href="/register"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                <UserPlus
                  className="h-4 w-4 text-[#047857]"
                  aria-hidden="true"
                />
                Daftar sebagai Customer
              </Link>

              <Link
                href="/register?role=provider"
                className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] p-4 text-left transition-colors hover:bg-[#ECFDF5]"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-white">
                    <Wrench className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#0F172A]">
                      Daftar sebagai Penyedia Jasa
                    </span>
                    <span className="block text-xs text-[#065F46]">
                      4 langkah mudah + verifikasi Admin Beresmi
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
              </Link>
            </section>
          </div>

          <section className="surface-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 text-[#047857]"
                aria-hidden="true"
              />
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Pertanyaan Umum & Panduan Layanan
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Informasi singkat mengenai cara kerja layanan Beresmi untuk pelanggan dan mitra.
            </p>
            <div className="mt-4 divide-y divide-[#E2E8F0]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#0F172A]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                          isOpen ? "rotate-180 text-[#047857]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={STATE_TRANSITION}
                          className="pb-2 text-xs leading-relaxed text-[#475569]"
                        >
                          {item.a}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // AUTHENTICATED VIEW (1-col mobile app layout -> 2-col professional desktop settings layout)
  const isAdmin = isAdminRole(user.role);
  const isProvider = user.role === "provider";

  const joinedDate = new Date(user.created_at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (Sticky Account Summary Sidebar on Laptop/Desktop) */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <section className="rounded-2xl bg-[#047857] bg-ops-grid p-5 text-white shadow-sm shadow-[#047857]/15">
            <div className="flex items-center gap-3.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 font-heading text-lg font-extrabold text-white">
                {getInitials(user.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {isAdmin ? (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isProvider ? (
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {getRoleLabel(user.role)}
                </span>
                <h1 className="mt-1 truncate font-heading text-xl font-extrabold text-white">
                  {user.full_name}
                </h1>
                <p className="truncate text-xs text-white/85">{user.email}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-white/15 pt-3 text-xs text-white/85">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
              <span className="tabular-nums">Bergabung {joinedDate}</span>
            </div>
          </section>

          {/* Role-Specific Quick Navigation Card */}
          <section className="surface-card space-y-2 rounded-2xl p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Pintasan Cepat
            </p>
            {isAdmin && (
              <Link
                href="/admin"
                className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70"
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Buka Panel Admin
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            {isProvider && (
              <Link
                href={
                  user.has_provider_profile
                    ? "/provider/dashboard"
                    : "/onboarding/provider"
                }
                className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70"
              >
                <span className="inline-flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  {user.has_provider_profile
                    ? "Dashboard & Status Online"
                    : "Lanjutkan Pendaftaran Mitra"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            {isCustomer && (
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                <Link
                  href="/"
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70"
                >
                  <span className="inline-flex items-center gap-2">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Pesan Jasa
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/history"
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#CBD5E1]"
                >
                  <span className="inline-flex items-center gap-2">
                    <ClipboardList
                      className="h-4 w-4 text-[#047857]"
                      aria-hidden="true"
                    />
                    Riwayat Pesanan
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[#64748B]"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            )}

            {/* Desktop Logout inside Sticky Sidebar */}
            <div className="hidden pt-2 lg:block">
              <button
                type="button"
                onClick={logout}
                disabled={loggingOut}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-2 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70 disabled:opacity-60"
              >
                {loggingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                )}
                Keluar dari Akun
              </button>
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN (Role-Specific Workspace + Account Settings) */}
        <div className="space-y-4 lg:col-span-8">
          {/* ADMIN-ONLY OPERATIONAL OVERVIEW (No Saved Addresses!) */}
          {isAdmin && (
            <section className="surface-card rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-5 w-5 text-[#047857]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#0F172A]">
                      Ringkasan Operasional Admin
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Status antrean verifikasi mitra & moderasi layanan Beresmi secara langsung.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46]"
                >
                  Kelola Sekarang
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {adminSummary && (
                <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
                  <Link
                    href="/admin"
                    className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3 transition-colors hover:border-[#EA580C] sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#C2410C]">
                      <span className="truncate">Menunggu</span>
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#C2410C] tabular-nums">
                      {adminSummary.pendingProviders}
                    </p>
                    <p className="mt-0.5 hidden text-xs text-[#9A3412] sm:block">
                      Verifikasi mitra
                    </p>
                  </Link>

                  <Link
                    href="/admin"
                    className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-3 transition-colors hover:border-[#047857] sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#047857]">
                      <span className="truncate">Mitra Aktif</span>
                      <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#047857] tabular-nums">
                      {adminSummary.activeProviders}
                    </p>
                    <p className="mt-0.5 hidden text-xs text-[#065F46] sm:block">
                      Terverifikasi
                    </p>
                  </Link>

                  <Link
                    href="/admin"
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 transition-colors hover:border-[#CBD5E1] sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#475569]">
                      <span className="truncate">Laporan</span>
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#C2410C]" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#0F172A] tabular-nums">
                      {adminSummary.unresolvedReports}
                    </p>
                    <p className="mt-0.5 hidden text-xs text-[#64748B] sm:block">
                      Perlu tinjauan
                    </p>
                  </Link>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569]">
                <p className="font-bold text-[#0F172A]">Hak Akses Akun Admin:</p>
                <ul className="mt-1.5 space-y-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                    <span>Menyetujui atau menolak registrasi penyedia jasa baru.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                    <span>Menangguhkan atau mengaktifkan kembali akun mitra bermasalah.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                    <span>Memantau laporan pelanggan dan ruang chat (mode baca-saja).</span>
                  </li>
                </ul>
              </div>
            </section>
          )}

          {/* PROVIDER-ONLY BUSINESS PROFILE SUMMARY (No Customer Saved Addresses!) */}
          {isProvider && (
            <section className="surface-card rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Briefcase
                    className="h-5 w-5 text-[#047857]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#0F172A]">
                      Profil Usaha Mitra
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Lokasi pangkalan & status Online dikelola dari Dashboard Mitra.
                    </p>
                  </div>
                </div>
                {providerSummary && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AccountStatusBadge status={providerSummary.status} />
                    {providerSummary.status === "active" && (
                      <AvailabilityBadge
                        isAvailable={providerSummary.is_available}
                      />
                    )}
                  </div>
                )}
              </div>

              {providerSummary ? (
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <span className="inline-block rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                      {providerSummary.category}
                    </span>
                    <p className="font-heading text-base font-bold text-[#0F172A]">
                      {providerSummary.business_name}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-[#475569]">
                      <MapPin
                        className="h-3.5 w-3.5 text-[#047857]"
                        aria-hidden="true"
                      />
                      Kec. {providerSummary.district}, {providerSummary.city}
                    </p>
                  </div>
                  <Link
                    href="/provider/dashboard"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46]"
                  >
                    Kelola di Dashboard
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] p-4 sm:flex-row sm:items-center">
                  <p className="text-xs font-semibold text-[#92400E]">
                    Profil penyedia jasa Anda belum lengkap. Selesaikan 4 langkah pendaftaran agar dapat diverifikasi Admin.
                  </p>
                  <Link
                    href="/onboarding/provider"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white"
                  >
                    Lengkapi Sekarang
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* CUSTOMER-ONLY SAVED ADDRESSES SECTION */}
          {isCustomer && (
            <section
              id="alamat"
              className="surface-card scroll-mt-24 rounded-2xl p-4 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bookmark
                    className="h-4 w-4 text-[#047857]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#0F172A]">
                      Alamat Tersimpan
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Pilih cepat 1-tap saat memesan jasa di Beranda.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddressForm((prev) => !prev);
                    setAddrError(null);
                  }}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]/70"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {showAddressForm ? "Tutup" : "Tambah"}
                </button>
              </div>

              {addrFeedback && (
                <div
                  role="status"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#047857]"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{addrFeedback}</span>
                </div>
              )}

              <AnimatePresence initial={false}>
                {showAddressForm && (
                  <motion.form
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={STATE_TRANSITION}
                    onSubmit={handleAddAddress}
                    className="mt-4 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    {addrError && (
                      <p
                        role="alert"
                        className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                      >
                        {addrError}
                      </p>
                    )}

                    <div>
                      <label
                        htmlFor="addr-label"
                        className="mb-1 block text-xs font-semibold text-[#0F172A]"
                      >
                        Label Alamat
                      </label>
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {LABEL_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAddrLabel(preset)}
                            className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                              addrLabel === preset
                                ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                                : "border-[#E2E8F0] bg-white text-[#475569]"
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input
                        id="addr-label"
                        type="text"
                        required
                        minLength={2}
                        maxLength={40}
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Contoh: Rumah, Kantor, Kos"
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="addr-city"
                          className="mb-1 block text-xs font-semibold text-[#0F172A]"
                        >
                          Kota / Kabupaten
                        </label>
                        <select
                          id="addr-city"
                          value={addrCity}
                          onChange={(e) =>
                            handleCityChange(e.target.value as CityName)
                          }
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
                          htmlFor="addr-district"
                          className="mb-1 block text-xs font-semibold text-[#0F172A]"
                        >
                          Kecamatan
                        </label>
                        <select
                          id="addr-district"
                          value={addrDistrict}
                          onChange={(e) => setAddrDistrict(e.target.value)}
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

                    <div>
                      <label
                        htmlFor="addr-detail"
                        className="mb-1 block text-xs font-semibold text-[#0F172A]"
                      >
                        Patokan Alamat (Opsional)
                      </label>
                      <input
                        id="addr-detail"
                        type="text"
                        maxLength={140}
                        value={addrDetail}
                        onChange={(e) => setAddrDetail(e.target.value)}
                        placeholder="Contoh: Jl. Pengayoman No. 12, pagar abu-abu"
                        className={inputClass}
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      Simpan Alamat
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>

              {addresses.length === 0 ? (
                <div className="mt-3.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center text-xs text-[#64748B]">
                  Belum ada alamat tersimpan. Tambahkan alamat rumah atau kantor untuk mempercepat pemesanan jasa.
                </div>
              ) : (
                <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <li
                      key={addr.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                          {addr.label}
                        </span>
                        <p className="mt-1 truncate text-xs font-bold text-[#0F172A]">
                          Kec. {addr.district}, {addr.city}
                        </p>
                        {addr.detail && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-[#475569]">
                            {addr.detail}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label={`Hapus alamat ${addr.label}`}
                        className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Account Information (Edit Name) */}
          <section className="surface-card rounded-2xl p-4 sm:p-6">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Informasi Akun
              </h2>
            </div>

            <form onSubmit={handleSaveName} className="mt-4 space-y-4">
              {nameFeedback && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#047857]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {nameFeedback}
                </div>
              )}
              {nameError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {nameError}
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-fullname"
                    className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="profile-fullname"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                  >
                    Email Akun
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={user.email}
                    className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-3.5 py-2.5 text-base text-[#64748B] sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingName || fullName.trim() === user.full_name}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 sm:w-auto"
                >
                  {savingName ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </section>

          {/* Security & Change Password */}
          <section className="surface-card rounded-2xl p-4 sm:p-6">
            <button
              type="button"
              aria-expanded={showPasswordSection}
              onClick={() => setShowPasswordSection((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound
                  className="h-4 w-4 text-[#047857]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block font-heading text-base font-bold text-[#0F172A]">
                    Keamanan & Kata Sandi
                  </span>
                  <span className="block text-xs text-[#64748B]">
                    Perbarui kata sandi akun Anda secara berkala.
                  </span>
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                  showPasswordSection ? "rotate-180 text-[#047857]" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {showPasswordSection && (
                <motion.form
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={STATE_TRANSITION}
                  onSubmit={handleChangePassword}
                  className="mt-4 space-y-3.5 border-t border-[#E2E8F0] pt-4"
                >
                  {pwdFeedback && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#047857]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {pwdFeedback}
                    </div>
                  )}
                  {pwdError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {pwdError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="current-password"
                      className="mb-1 block text-xs font-semibold text-[#0F172A]"
                    >
                      Kata Sandi Saat Ini
                    </label>
                    <div className="relative">
                      <input
                        id="current-password"
                        type={showPwdFields ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Masukkan kata sandi lama"
                        className={`${inputClass} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwdFields((prev) => !prev)}
                        aria-label={
                          showPwdFields
                            ? "Sembunyikan kata sandi"
                            : "Tampilkan kata sandi"
                        }
                        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B]"
                      >
                        {showPwdFields ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="new-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A]"
                      >
                        Kata Sandi Baru (min. 8 karakter)
                      </label>
                      <input
                        id="new-password"
                        type={showPwdFields ? "text" : "password"}
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Buat kata sandi baru"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A]"
                      >
                        Ulangi Kata Sandi Baru
                      </label>
                      <input
                        id="confirm-password"
                        type={showPwdFields ? "text" : "password"}
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi baru"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 sm:w-auto"
                    >
                      {savingPassword ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <KeyRound className="h-4 w-4" aria-hidden="true" />
                      )}
                      Perbarui Kata Sandi
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </section>

          {/* Short FAQ Section */}
          <section className="surface-card rounded-2xl p-4 sm:p-6">
            <div className="flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 text-[#047857]"
                aria-hidden="true"
              />
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Pusat Bantuan
              </h2>
            </div>

            <div className="mt-2.5 divide-y divide-[#E2E8F0]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className="py-2 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#0F172A]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                          isOpen ? "rotate-180 text-[#047857]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={STATE_TRANSITION}
                          className="pb-2 text-xs leading-relaxed text-[#475569]"
                        >
                          {item.a}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Mobile-Only Logout Button */}
          <section className="pt-1 lg:hidden">
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#FECACA] bg-[#FEE2E2] px-5 py-3 text-sm font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70 active:bg-[#FECACA] disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              Keluar dari Akun
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
