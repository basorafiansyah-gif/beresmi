"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  MapPin,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSafeNextPath } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const safeNext = getSafeNextPath(searchParams.get("next"));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as {
        user?: PublicUser;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setErrorMsg(data.error ?? "Gagal masuk. Periksa kembali akun Anda.");
        return;
      }

      setUser(data.user);

      if (data.user.role === "provider" && !data.user.has_provider_profile) {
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
    <div className="mx-auto max-w-4xl py-1 sm:py-6">
      <div className="surface-card grid overflow-hidden rounded-2xl lg:grid-cols-12">
        {/* Brand Context Column */}
        <aside className="hidden flex-col justify-between bg-[#047857] bg-ops-grid p-7 text-white lg:col-span-5 lg:flex">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#065F46] px-3 py-1 text-xs font-semibold text-white">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Beresmi Lokal
            </span>
            <h2 className="mt-4 font-heading text-2xl font-extrabold leading-snug">
              Satu akun untuk layanan cepat & transparan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/90">
              Masuk sesuai peran Anda sebagai Customer, Mitra Penyedia Jasa, atau Admin pengelola verifikasi Beresmi.
            </p>
          </div>

          <ul className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-white/95">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
              <span>Pemesanan langsung untuk 6 kategori jasa rumah & kendaraan.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
              <span>Setiap pendaftaran penyedia jasa melewati verifikasi Admin.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
              <span>Cakupan wilayah Makassar, Maros, dan Gowa.</span>
            </li>
          </ul>
        </aside>

        {/* Form Column */}
        <section className="p-5 sm:p-8 lg:col-span-7">
          <div className="mb-6">
            <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
              Masuk ke Beresmi
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Akses pemesanan jasa instan, dashboard mitra, atau panel admin Beresmi.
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
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Email
              </label>
              <input
                id="login-email"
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
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  maxLength={128}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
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
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#047857] px-4 py-3 text-base font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46] active:bg-[#05684C] disabled:opacity-60 sm:text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Masuk
                </>
              )}
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-5 text-center text-sm text-[#475569]">
            <p>
              Belum punya akun?{" "}
              <Link
                href={
                  safeNext
                    ? `/register?next=${encodeURIComponent(safeNext)}`
                    : "/register"
                }
                className="inline-block py-1 font-semibold text-[#047857] hover:underline"
              >
                Daftar sekarang
              </Link>
            </p>
            <Link
              href="/register?role=provider"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] px-4 py-2.5 text-sm font-bold text-[#047857] transition-colors hover:bg-[#ECFDF5] active:bg-[#D1FAE5]"
            >
              <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
              Daftar sebagai Penyedia Jasa
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-8 text-center text-sm text-[#475569]">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
