import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getActiveOfferForProvider } from "@/lib/dispatch";
import {
  getProviderByUserId,
  getProviderStats,
  listProviderReviews,
} from "@/lib/queries";
import { ProviderDashboardClient } from "@/components/ProviderDashboardClient";

export const dynamic = "force-dynamic";

export default async function ProviderDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/provider/dashboard");
  }

  if (user.role !== "provider") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Akses Khusus Penyedia Jasa
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Halaman dashboard mitra hanya dapat diakses oleh akun penyedia jasa.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const provider = await getProviderByUserId(user.id);
  if (!provider) {
    redirect("/onboarding/provider");
  }

  const [{ offer, activeRequestId }, stats, reviews] = await Promise.all([
    getActiveOfferForProvider(provider.id),
    getProviderStats(provider.id),
    listProviderReviews(provider.id),
  ]);
  stats.active_request_id = activeRequestId;

  return (
    <ProviderDashboardClient
      initialProvider={provider}
      initialStats={stats}
      initialOffer={offer}
      initialServerNow={new Date().toISOString()}
      initialReviews={reviews}
    />
  );
}
