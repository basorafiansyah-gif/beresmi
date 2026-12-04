"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, UserPlus, Wrench } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSafeNextPath } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "provider">("customer");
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
    "min-h-[44px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20";

  return (
    <div className="mx-auto max-w-md py-4">
      <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-6">
        <div className="mb-5">
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
            Daftar Akun Beresmi
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Gabung untuk memesan jasa lokal instan atau menerima order di Makassar, Maros & Gowa.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-[10px] border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[#0F172A]">
              Pilih Peran Akun
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole("customer")}
                className={`flex min-h-[76px] flex-col items-start justify-center gap-1 rounded-[10px] border p-3 text-left transition-colors ${
                  role === "customer"
                    ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="text-sm font-bold text-[#0F172A]">
                  Customer
                </span>
                <span className="text-xs text-[#64748B]">
                  Pesan jasa instan & chat
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("provider")}
                className={`flex min-h-[76px] flex-col items-start justify-center gap-1 rounded-[10px] border p-3 text-left transition-colors ${
                  role === "provider"
                    ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
                <span className="text-sm font-bold text-[#0F172A]">
                  Penyedia Jasa
                </span>
                <span className="text-xs text-[#64748B]">
                  Tawarkan keahlian Anda
                </span>
              </button>
            </div>
          </fieldset>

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
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Buat kata sandi (minimal 8 karakter)"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#115E59] disabled:opacity-60"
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

        <p className="mt-5 text-center text-sm text-[#475569]">
          Sudah punya akun?{" "}
          <Link
            href={
              safeNext
                ? `/login?next=${encodeURIComponent(safeNext)}`
                : "/login"
            }
            className="font-semibold text-[#0F766E] hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </section>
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
