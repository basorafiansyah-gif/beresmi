import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  listAllProvidersForAdmin,
  listReportsForAdmin,
} from "@/lib/queries";
import { isAdminRole } from "@/lib/types";
import { AdminPanelClient } from "@/components/AdminPanelClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdminRole(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#FECACA] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Akses Ditolak
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Halaman panel admin ini hanya dapat diakses oleh akun Admin Beresmi.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const [reports, providers] = await Promise.all([
    listReportsForAdmin(),
    listAllProvidersForAdmin(),
  ]);

  return (
    <AdminPanelClient initialReports={reports} initialProviders={providers} />
  );
}
