"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  REPORT_REASON_LABELS,
  type AdminReportItem,
  type ProviderProfile,
  type ProviderStatus,
} from "@/lib/types";
import { AccountStatusBadge, AvailabilityBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";
import { SPRING_TACTILE } from "@/lib/motion";

type AdminProviderRow = ProviderProfile & {
  owner_email: string;
  owner_name: string;
  completed_count: number;
};

interface AdminPanelClientProps {
  initialReports: AdminReportItem[];
  initialProviders: AdminProviderRow[];
}

export function AdminPanelClient({
  initialReports,
  initialProviders,
}: AdminPanelClientProps) {
  const [reports, setReports] = useState<AdminReportItem[]>(initialReports);
  const [providers, setProviders] =
    useState<AdminProviderRow[]>(initialProviders);

  const [activeTab, setActiveTab] = useState<"reports" | "providers">(
    "reports"
  );
  const [reportFilter, setReportFilter] = useState<
    "all" | "unresolved" | "resolved"
  >("unresolved");
  const [providerFilter, setProviderFilter] = useState<
    "all" | "active" | "suspended"
  >("all");
  const [providerQuery, setProviderQuery] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const unresolvedCount = reports.filter((r) => !r.is_resolved).length;
  const activeCount = providers.filter((p) => p.status === "active").length;
  const suspendedCount = providers.filter(
    (p) => p.status === "suspended"
  ).length;

  async function toggleProviderStatus(
    providerId: string,
    targetStatus: ProviderStatus
  ) {
    setBusyId(providerId);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/admin/providers/${providerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus }),
      });
      const data = (await res.json()) as {
        provider?: ProviderProfile;
        error?: string;
      };
      if (!res.ok || !data.provider) {
        setErrorMsg(data.error ?? "Gagal mengubah status penyedia.");
        return;
      }

      setProviders((prev) =>
        prev.map((p) =>
          p.id === providerId ? { ...p, status: targetStatus } : p
        )
      );
      setReports((prev) =>
        prev.map((r) =>
          r.provider_id === providerId
            ? { ...r, provider_status: targetStatus }
            : r
        )
      );
      setFeedbackMsg(
        targetStatus === "suspended"
          ? "Akun penyedia jasa ditangguhkan dan dikecualikan dari dispatch real-time."
          : "Akun penyedia jasa diaktifkan kembali."
      );
    } catch {
      setErrorMsg("Gagal memperbarui status penyedia jasa.");
    } finally {
      setBusyId(null);
    }
  }

  async function setReportResolved(reportId: string, isResolved: boolean) {
    setBusyId(reportId);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_resolved: isResolved }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setErrorMsg(data.error ?? "Gagal memperbarui laporan.");
        return;
      }

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, is_resolved: isResolved } : r
        )
      );
      setFeedbackMsg(
        isResolved
          ? "Laporan ditandai selesai."
          : "Laporan dibuka kembali."
      );
    } catch {
      setErrorMsg("Gagal memperbarui status laporan.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredReports = reports.filter((r) => {
    if (reportFilter === "unresolved") return !r.is_resolved;
    if (reportFilter === "resolved") return r.is_resolved;
    return true;
  });

  const filteredProviders = providers.filter((p) => {
    if (providerFilter !== "all" && p.status !== providerFilter) return false;
    if (providerQuery.trim()) {
      const q = providerQuery.trim().toLowerCase();
      return (
        p.business_name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.owner_email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Panel Moderasi Superadmin Beresmi
        </span>
        <h1 className="mt-2 font-heading text-2xl font-bold text-[#0F172A]">
          Pengawasan Penyedia Jasa & Laporan Masuk
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Tinjau laporan pelanggan dan kelola status aktif atau penangguhan akun mitra.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Laporan Terbuka
          </span>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#EA580C] tabular-nums">
            {unresolvedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Total Penyedia
          </span>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {providers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Status Aktif
          </span>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#047857] tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Ditangguhkan
          </span>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#DC2626] tabular-nums">
            {suspendedCount}
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#047857]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedbackMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-semibold text-[#DC2626]"
        >
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("reports")}
          className={`relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
            activeTab === "reports"
              ? "text-white"
              : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#ECFDF5]"
          }`}
        >
          {activeTab === "reports" && (
            <motion.span
              layoutId="admin-active-tab"
              transition={SPRING_TACTILE}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-[#047857]"
            />
          )}
          <AlertTriangle className="relative z-10 h-4 w-4" />
          <span className="relative z-10">Laporan Profil ({reports.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("providers")}
          className={`relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
            activeTab === "providers"
              ? "text-white"
              : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#ECFDF5]"
          }`}
        >
          {activeTab === "providers" && (
            <motion.span
              layoutId="admin-active-tab"
              transition={SPRING_TACTILE}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-[#047857]"
            />
          )}
          <Users className="relative z-10 h-4 w-4" />
          <span className="relative z-10">Daftar Penyedia Jasa ({providers.length})</span>
        </button>
      </div>

      {/* Reports Tab */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "unresolved", label: "Belum Selesai" },
                { id: "resolved", label: "Sudah Selesai" },
                { id: "all", label: "Semua Laporan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setReportFilter(opt.id)}
                className={`min-h-[44px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  reportFilter === opt.id
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
              Tidak ada laporan pada filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <article
                  key={rep.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                          {REPORT_REASON_LABELS[rep.reason]}
                        </span>
                        {rep.is_resolved ? (
                          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                            Selesai
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
                            Perlu Tinjauan
                          </span>
                        )}
                        <AccountStatusBadge status={rep.provider_status} />
                      </div>

                      <h2 className="font-heading text-base font-bold text-[#0F172A]">
                        {rep.provider_business_name}
                      </h2>

                      <p className="text-xs text-[#64748B]">
                        {rep.category} • Kec. {rep.provider_district},{" "}
                        {rep.provider_city}
                      </p>

                      {rep.notes && (
                        <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#475569]">
                          &ldquo;{rep.notes}&rdquo;
                        </p>
                      )}

                      <p className="text-xs text-[#64748B] tabular-nums">
                        Pelapor: {rep.reporter_name} ({rep.reporter_email}) •{" "}
                        {new Date(rep.created_at).toLocaleString("id-ID")}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() =>
                          setReportResolved(rep.id, !rep.is_resolved)
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
                      >
                        {busyId === rep.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        {rep.is_resolved ? "Buka Kembali" : "Tandai Selesai"}
                      </button>

                      {rep.provider_status === "active" ? (
                        <button
                          type="button"
                          disabled={busyId === rep.provider_id}
                          onClick={() =>
                            toggleProviderStatus(rep.provider_id, "suspended")
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Tangguhkan Akun
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === rep.provider_id}
                          onClick={() =>
                            toggleProviderStatus(rep.provider_id, "active")
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Aktifkan Kembali
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Providers Tab */}
      {activeTab === "providers" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={providerQuery}
                onChange={(e) => setProviderQuery(e.target.value)}
                placeholder="Cari nama usaha, email, kategori, atau kecamatan..."
                className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-3 pl-10 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "active", label: "Aktif" },
                  { id: "suspended", label: "Ditangguhkan" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProviderFilter(opt.id)}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    providerFilter === opt.id
                      ? "border-[#047857] bg-[#047857] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredProviders.map((prov) => (
              <article
                key={prov.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                      {prov.category}
                    </span>
                    <AccountStatusBadge status={prov.status} />
                    <AvailabilityBadge isAvailable={prov.is_available} />
                  </div>

                  <h2 className="font-heading text-base font-bold text-[#0F172A]">
                    {prov.business_name}
                  </h2>

                  <p className="text-xs text-[#475569]">
                    Pemilik: {prov.owner_name} ({prov.owner_email}) • Kec.{" "}
                    {prov.district}, {prov.city}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] tabular-nums">
                    <span>Order selesai: {prov.completed_count}</span>
                    <StarDisplay
                      rating={prov.rating_avg}
                      count={prov.review_count}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {prov.status === "active" ? (
                    <button
                      type="button"
                      disabled={busyId === prov.id}
                      onClick={() => toggleProviderStatus(prov.id, "suspended")}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
                    >
                      {busyId === prov.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      Tangguhkan
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === prov.id}
                      onClick={() => toggleProviderStatus(prov.id, "active")}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                    >
                      {busyId === prov.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      Aktifkan
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
