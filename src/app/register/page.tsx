"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  UserPlus,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSafeNextPath } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

const PROVIDER_STEPS = [
  {
    step: 1,
    title: "Buat Akun Mitra",
    desc: "Isi nama lengkap, email aktif, dan kata sandi akun Anda.",
  },
  {
    step: 2,
    title: "Lengkapi Profil & Lokasi",
    desc: "Pilih 1 dari 6 kategori jasa, tarif, kontak WA, dan pin lokasi peta.",
  },
  {
    step: 3,
    title: "Verifikasi Admin Beresmi",
    desc: "Tim Admin meninjau data & dokumen pendaftaran Anda.",
  },
  {
    step: 4,
    title: "Aktif & Terima Order",
    desc: "Setelah disetujui, aktifkan status Online di Dashboard Mitra.",
  },
];

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const queryRole =
    searchParams.get("role") === "provider" ? "provider" : "customer";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<
    "customer" | "provider" | null
  >(null);
  const role = selectedRole ?? queryRole;
  const setRole = (next: "customer" | "provider") => setSelectedRole(next);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const safeNext = getSafeNextPath(searchParams.get("next"));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
        }),
      });

      const data = (await res.json()) as {
        user?: PublicUser;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setErrorMsg(data.error ?? "Pendaftaran gagal. Periksa data Anda.");
        return;
      }

      setUser(data.user);

      if (data.user.role === "provider") {
        router.push("/onboarding/provider");
      } else if (safeNext) {
        router.push(safeNext);
      } else {
        router.push(data.redirectTo ?? "/");
      }
      router.refresh();
    } catch {
      setErrorMsg("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm";

  return (
    <div className="mx-auto max-w-5xl py-1 sm:py-6">
      <div className="surface-card grid overflow-hidden rounded-2xl lg:grid-cols-12">
        {/* Contextual Guide Column (below form on mobile, left column on desktop) */}
        <aside className="order-2 flex flex-col justify-between bg-[#047857] bg-ops-grid p-5 text-white sm:p-7 lg:order-1 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#065F46] px-3 py-1 text-xs font-semibold text-white">
              {role === "provider" ? (
                <>
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  Program Mitra Beresmi
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Akun Pelanggan Beresmi
                </>
              )}
            </span>

            <h2 className="mt-4 font-heading text-2xl font-extrabold leading-snug">
              {role === "provider"
                ? "Langkah Pendaftaran Penyedia Jasa"
                : "Pesan tukang & teknisi terpercaya lebih cepat"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/90">
              {role === "provider"
                ? "Ikuti 4 tahap terstruktur agar profil jasa Anda terverifikasi Admin dan siap menerima order di Makassar, Maros, dan Gowa."
                : "Daftar gratis dalam hitungan detik untuk memesan 6 kategori jasa rumah tangga dan kendaraan dengan chat langsung."}
            </p>

            {role === "provider" ? (
              <ol className="mt-6 space-y-3">
                {PROVIDER_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#065F46]/85 p-3"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                        item.step === 1
                          ? "bg-white text-[#047857]"
                          : "border border-white/30 bg-[#047857] text-white"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">
                        {item.title}
                        {item.step === 1 && (
                          <span className="ml-2 rounded-full bg-[#10B981]/25 px-2 py-0.5 text-[11px] font-semibold text-[#ECFDF5]">
                            Tahap ini
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-white/85">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <ul className="mt-6 space-y-3 border-t border-white/15 pt-5 text-xs text-white/95">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
                  <span>6 kategori baku: Bangunan, AC/Elektronik, Jahit, Sedot WC, Ledeng, dan Montir.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
                  <span>Gunakan GPS atau pilih kecamatan acuan di Makassar, Maros, & Gowa.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
                  <span>Riwayat pesanan, chat koordinasi, dan ulasan tersimpan rapi.</span>
                </li>
              </ul>
            )}
          </div>

          <p className="mt-6 text-xs text-white/80">
            Wilayah operasional: Kota Makassar, Kabupaten Maros, dan Kabupaten Gowa.
          </p>
        </aside>

        {/* Registration Form Column (first on mobile for immediate access) */}
        <section className="order-1 p-5 sm:p-8 lg:order-2 lg:col-span-7">
          <div className="mb-5">
            <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
              Daftar Akun Beresmi
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Gabung untuk memesan jasa lokal instan atau mendaftar sebagai penyedia jasa terverifikasi.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div role="group" aria-labelledby="role-select-label">
              <p
                id="role-select-label"
                className="mb-2 text-sm font-semibold text-[#0F172A]"
              >
                Pilih Peran Akun
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  aria-pressed={role === "customer"}
                  onClick={() => setRole("customer")}
                  className={`relative z-10 flex min-h-[88px] w-full flex-col items-start justify-center gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                    role === "customer"
                      ? "border-[#047857] bg-[#ECFDF5] text-[#047857] ring-2 ring-[#047857]/15"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] active:bg-[#F8FAFC]"
                  }`}
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#0F172A]">
                    Customer
                  </span>
                  <span className="text-xs text-[#64748B]">
                    Pesan jasa instan & chat
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={role === "provider"}
                  onClick={() => setRole("provider")}
                  className={`relative z-10 flex min-h-[88px] w-full flex-col items-start justify-center gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                    role === "provider"
                      ? "border-[#047857] bg-[#ECFDF5] text-[#047857] ring-2 ring-[#047857]/15"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] active:bg-[#F8FAFC]"
                  }`}
                >
                  <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#0F172A]">
                    Penyedia Jasa
                  </span>
                  <span className="text-xs text-[#64748B]">
                    Tawarkan keahlian Anda
                  </span>
                </button>
              </div>
            </div>

            {/* Compact mobile step preview when Penyedia Jasa is chosen */}
            {role === "provider" && (
              <div className="rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] p-3 text-xs text-[#065F46] lg:hidden">
                <p className="font-bold text-[#047857]">
                  Alur Pendaftaran Mitra (4 Langkah):
                </p>
                <p className="mt-1 leading-relaxed">
                  1. Buat Akun → 2. Isi Profil & Peta → 3. Verifikasi Admin → 4. Aktif & Terima Order
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="reg-name"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Nama Lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Muhammad Yusuf"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Kata Sandi (min. 8 karakter)
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Buat kata sandi (minimal 8 karakter)"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Gunakan kombinasi huruf dan angka minimal 8 karakter.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#047857] px-4 py-3 text-base font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46] active:bg-[#05684C] disabled:opacity-60 sm:text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mendaftarkan...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {role === "provider"
                    ? "Daftar & Lanjut Onboarding Mitra"
                    : "Daftar Sebagai Customer"}
                </>
              )}
            </button>
          </form>

          <p className="mt-5 border-t border-[#E2E8F0] pt-5 text-center text-sm text-[#475569]">
            Sudah punya akun?{" "}
            <Link
              href={
                safeNext
                  ? `/login?next=${encodeURIComponent(safeNext)}`
                  : "/login"
              }
              className="font-semibold text-[#047857] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-8 text-center text-sm text-[#475569]">
          Memuat halaman pendaftaran...
        </div>
      }
    >
      <RegisterFormInner />
    </Suspense>
  );
}
