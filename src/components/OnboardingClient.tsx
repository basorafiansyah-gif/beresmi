"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ProviderForm } from "@/components/ProviderForm";

export function OnboardingClient() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <span className="inline-flex rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
          Langkah Terakhir Mitra Beresmi
        </span>
        <h1 className="mt-2 font-heading text-2xl font-bold text-[#0F172A]">
          Lengkapi Profil Penyedia Jasa
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Begitu disimpan, profil jasa Anda langsung aktif dan Online untuk menerima order real-time di wilayah Makassar, Maros, dan Gowa.
        </p>

        <div className="mt-6">
          <ProviderForm
            mode="create"
            onSuccess={async () => {
              await refreshUser();
              router.push("/provider/dashboard");
              router.refresh();
            }}
          />
        </div>
      </div>
    </div>
  );
}
