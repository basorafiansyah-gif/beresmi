"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSafeNextPath } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    "min-h-[44px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20";

  return (
    <div className="mx-auto max-w-md py-4">
      <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-6">
        <div className="mb-5">
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
            Masuk ke Beresmi
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Akses pemesanan jasa instan, ruang chat, atau dashboard mitra Beresmi.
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
            <input
              id="login-password"
              type="password"
              required
              maxLength={128}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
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

        <p className="mt-5 text-center text-sm text-[#475569]">
          Belum punya akun?{" "}
          <Link
            href={
              safeNext
                ? `/register?next=${encodeURIComponent(safeNext)}`
                : "/register"
            }
            className="font-semibold text-[#0F766E] hover:underline"
          >
            Daftar sekarang
          </Link>
        </p>
      </section>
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
