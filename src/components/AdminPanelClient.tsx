"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { OFFICIAL_CATEGORIES, type ServiceCategory } from "@/lib/categories";
import {
  REPORT_REASON_LABELS,
  type AdminReportItem,
  type ProviderProfile,
  type ProviderStatus,
} from "@/lib/types";
import { AccountStatusBadge, AvailabilityBadge } from "./StatusBadge";
import { StarDisplay } from "./StarRating";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";

type AdminProviderRow = ProviderProfile & {
  owner_email: string;
  owner_name: string;
  completed_count: number;
};

interface AdminPanelClientProps {
  initialReports: AdminReportItem[];
  initialProviders: AdminProviderRow[];
}

const REJECTION_PRESETS = [
  "Deskripsi layanan dan estimasi tarif masih terlalu singkat, mohon lengkapi detailnya.",
  "Titik koordinat peta belum sesuai dengan kecamatan usaha yang dipilih.",
  "Nomor WhatsApp aktif belum dapat dihubungi untuk verifikasi.",
  "Foto identitas atau bukti keahlian belum jelas, mohon unggah ulang.",
];

export function AdminPanelClient({
  initialReports,
  initialProviders,
}: AdminPanelClientProps) {
  const [reports, setReports] = useState<AdminReportItem[]>(initialReports);
  const [providers, setProviders] =
    useState<AdminProviderRow[]>(initialProviders);

  const [activeTab, setActiveTab] = useState<
    "registrations" | "providers" | "reports"
  >("registrations");
  const [registrationFilter, setRegistrationFilter] = useState<
    "pending" | "rejected" | "all"
  >("pending");
  const [registrationQuery, setRegistrationQuery] = useState("");

  const [reportFilter, setReportFilter] = useState<
    "all" | "unresolved" | "resolved"
  >("unresolved");
  const [providerFilter, setProviderFilter] = useState<
    "all" | ProviderStatus
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | ServiceCategory
  >("all");
  const [providerQuery, setProviderQuery] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<AdminProviderRow | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");
  const [rejectModalError, setRejectModalError] = useState<string | null>(null);

  // Photo lightbox modal state
  const [previewPhoto, setPreviewPhoto] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (previewPhoto) setPreviewPhoto(null);
        else if (rejectTarget && !busyId) {
          setRejectTarget(null);
          setRejectReason("");
          setRejectModalError(null);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewPhoto, rejectTarget, busyId]);

  const pendingProviders = providers.filter((p) => p.status === "pending");
  const rejectedProviders = providers.filter((p) => p.status === "rejected");
  const activeProviders = providers.filter((p) => p.status === "active");
  const suspendedProviders = providers.filter((p) => p.status === "suspended");
  const unresolvedCount = reports.filter((r) => !r.is_resolved).length;

  async function refreshAdminData() {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/reports", { cache: "no-store" });
      if (!res.ok) {
        setErrorMsg("Gagal memuat ulang data admin.");
        return;
      }
      const data = (await res.json()) as {
        reports?: AdminReportItem[];
        providers?: AdminProviderRow[];
      };
      if (data.reports) setReports(data.reports);
      if (data.providers) setProviders(data.providers);
    } catch {
      setErrorMsg("Koneksi gagal saat memuat ulang data admin.");
    } finally {
      setRefreshing(false);
    }
  }

  async function updateProviderStatus(
    providerId: string,
    targetStatus: ProviderStatus,
    rejectionReason?: string
  ) {
    setBusyId(providerId);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/admin/providers/${providerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          ...(rejectionReason ? { rejection_reason: rejectionReason } : {}),
        }),
      });
      const data = (await res.json()) as {
        provider?: ProviderProfile;
        error?: string;
      };
      if (!res.ok || !data.provider) {
        const err = data.error ?? "Gagal mengubah status penyedia.";
        if (rejectTarget) setRejectModalError(err);
        else setErrorMsg(err);
        return false;
      }

      const updatedProv = data.provider;
      setProviders((prev) =>
        prev.map((p) =>
          p.id === providerId
            ? {
                ...p,
                status: updatedProv.status,
                is_available: updatedProv.is_available,
                rejection_reason: updatedProv.rejection_reason,
                reviewed_at: updatedProv.reviewed_at,
                reviewed_by: updatedProv.reviewed_by,
              }
            : p
        )
      );
      setReports((prev) =>
        prev.map((r) =>
          r.provider_id === providerId
            ? { ...r, provider_status: updatedProv.status }
            : r
        )
      );

      if (targetStatus === "active") {
        setFeedbackMsg(
          `Pendaftaran "${updatedProv.business_name}" diterima dan akun penyedia jasa kini aktif.`
        );
      } else if (targetStatus === "rejected") {
        setFeedbackMsg(
          `Pendaftaran "${updatedProv.business_name}" ditolak dengan catatan perbaikan.`
        );
      } else if (targetStatus === "suspended") {
        setFeedbackMsg(
          "Akun penyedia jasa ditangguhkan dan dikecualikan dari dispatch real-time."
        );
      }
      return true;
    } catch {
      const err = "Gagal memperbarui status penyedia jasa.";
      if (rejectTarget) setRejectModalError(err);
      else setErrorMsg(err);
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setRejectModalError(
        "Mohon isi alasan penolakan minimal 5 karakter agar pendaftar tahu bagian yang perlu diperbaiki."
      );
      return;
    }
    setRejectModalError(null);
    const ok = await updateProviderStatus(
      rejectTarget.id,
      "rejected",
      trimmed
    );
    if (ok) {
      setRejectTarget(null);
      setRejectReason("");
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

  const registrationCandidates = providers.filter((p) => {
    if (registrationFilter === "pending") return p.status === "pending";
    if (registrationFilter === "rejected") return p.status === "rejected";
    return p.status === "pending" || p.status === "rejected";
  });

  const filteredRegistrations = registrationCandidates.filter((p) => {
    if (!registrationQuery.trim()) return true;
    const q = registrationQuery.trim().toLowerCase();
    return (
      p.business_name.toLowerCase().includes(q) ||
      p.owner_name.toLowerCase().includes(q) ||
      p.owner_email.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    );
  });

  const filteredReports = reports.filter((r) => {
    if (reportFilter === "unresolved") return !r.is_resolved;
    if (reportFilter === "resolved") return r.is_resolved;
    return true;
  });

  const filteredProviders = providers.filter((p) => {
    if (providerFilter !== "all" && p.status !== providerFilter) return false;
    if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
    if (providerQuery.trim()) {
      const q = providerQuery.trim().toLowerCase();
      return (
        p.business_name.toLowerCase().includes(q) ||
        p.owner_name.toLowerCase().includes(q) ||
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
      {/* Admin Operational Header */}
      <section className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Panel Admin Beresmi
          </span>
          <h1 className="mt-2 font-heading text-xl font-extrabold text-[#0F172A] sm:text-2xl">
            Verifikasi Penyedia Jasa & Moderasi Layanan
          </h1>
          <p className="mt-1 text-xs text-[#475569] sm:text-sm">
            Terima atau tolak registrasi mitra baru, pantau seluruh penyedia jasa, dan tindak lanjuti laporan pelanggan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAdminData()}
          disabled={refreshing}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#D1FAE5] hover:bg-[#ECFDF5] hover:text-[#047857] disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Muat Ulang Data
        </button>
      </section>

      {/* Interactive KPI Metric Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab("registrations");
            setRegistrationFilter("pending");
          }}
          className={`rounded-2xl border p-4 text-left transition-all ${
            pendingProviders.length > 0
              ? "border-[#FED7AA] bg-[#FFF7ED] shadow-2xs hover:border-[#EA580C]"
              : "surface-card-interactive"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Menunggu
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2410C]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-2xl font-extrabold text-[#C2410C] tabular-nums sm:text-3xl">
            {pendingProviders.length}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            Antrean verifikasi mitra
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("providers");
            setProviderFilter("active");
          }}
          className="surface-card-interactive rounded-2xl p-4 text-left hover:border-[#047857]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Mitra Aktif
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-2xl font-extrabold text-[#047857] tabular-nums sm:text-3xl">
            {activeProviders.length}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            Siap terima dispatch
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("reports");
            setReportFilter("unresolved");
          }}
          className="surface-card-interactive rounded-2xl p-4 text-left hover:border-[#EA580C]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Laporan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-2xl font-extrabold text-[#0F172A] tabular-nums sm:text-3xl">
            {unresolvedCount}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            Laporan belum selesai
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("providers");
            setProviderFilter("suspended");
          }}
          className="surface-card-interactive rounded-2xl p-4 text-left hover:border-[#FECACA]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Nonaktif
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-2xl font-extrabold text-[#B91C1C] tabular-nums sm:text-3xl">
            {rejectedProviders.length + suspendedProviders.length}
          </p>
          <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
            {rejectedProviders.length} ditolak • {suspendedProviders.length} ditangguhkan
          </p>
        </button>
      </div>

      {/* Feedback & Error Alerts */}
      <AnimatePresence initial={false}>
        {feedbackMsg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            className="flex items-center gap-2 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#047857]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedbackMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {errorMsg && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={STATE_TRANSITION}
            className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-semibold text-[#B91C1C]"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Accessible Operational Tab Bar (single scrollable row on mobile) */}
      <div
        role="tablist"
        aria-label="Navigasi bagian panel admin"
        className="flex flex-nowrap gap-2 overflow-x-auto border-b border-[#E2E8F0] pb-3 no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "registrations"}
          onClick={() => setActiveTab("registrations")}
          className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
            activeTab === "registrations"
              ? "text-white"
              : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#ECFDF5]"
          }`}
        >
          {activeTab === "registrations" && (
            <motion.span
              layoutId="admin-active-tab"
              transition={SPRING_TACTILE}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-[#047857]"
            />
          )}
          <Briefcase className="relative z-10 h-4 w-4" aria-hidden="true" />
          <span className="relative z-10">Pendaftaran Mitra</span>
          <span
            className={`relative z-10 rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${
              activeTab === "registrations"
                ? "bg-white/20 text-white"
                : pendingProviders.length > 0
                  ? "bg-[#FFF7ED] text-[#C2410C]"
                  : "bg-[#F1F5F9] text-[#475569]"
            }`}
          >
            {pendingProviders.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "providers"}
          onClick={() => setActiveTab("providers")}
          className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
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
          <Users className="relative z-10 h-4 w-4" aria-hidden="true" />
          <span className="relative z-10">
            Daftar Penyedia Jasa ({providers.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "reports"}
          onClick={() => setActiveTab("reports")}
          className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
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
          <AlertTriangle
            className="relative z-10 h-4 w-4"
            aria-hidden="true"
          />
          <span className="relative z-10">
            Laporan Profil ({reports.length})
          </span>
        </button>
      </div>

      {/* TAB 1: PROVIDER REGISTRATION APPROVAL QUEUE */}
      {activeTab === "registrations" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={registrationQuery}
                onChange={(e) => setRegistrationQuery(e.target.value)}
                placeholder="Cari pendaftar berdasarkan nama usaha, pemilik, kategori, atau kecamatan..."
                aria-label="Cari pendaftaran penyedia jasa"
                className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-3 pl-10 text-base text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: "pending",
                    label: `Menunggu (${pendingProviders.length})`,
                  },
                  {
                    id: "rejected",
                    label: `Ditolak (${rejectedProviders.length})`,
                  },
                  { id: "all", label: "Semua Pengajuan" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRegistrationFilter(opt.id)}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold tabular-nums transition-colors ${
                    registrationFilter === opt.id
                      ? "border-[#047857] bg-[#047857] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRegistrations.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
              <CheckCircle2
                className="mx-auto h-10 w-10 text-[#047857]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-heading text-base font-bold text-[#0F172A]">
                {registrationFilter === "pending"
                  ? "Tidak Ada Antrean Verifikasi"
                  : "Tidak Ada Data Pendaftaran"}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {registrationFilter === "pending"
                  ? "Semua pendaftaran penyedia jasa sudah ditinjau."
                  : "Tidak ada pengajuan pendaftaran pada filter ini."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRegistrations.map((prov) => (
                <article
                  key={prov.id}
                  data-testid={`registration-card-${prov.id}`}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                          {prov.category}
                        </span>
                        <AccountStatusBadge status={prov.status} />
                        <span className="text-xs text-[#64748B] tabular-nums">
                          Diajukan:{" "}
                          {new Date(
                            prov.submitted_at || prov.updated_at
                          ).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-heading text-lg font-extrabold text-[#0F172A]">
                          {prov.business_name}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#475569]">
                          Pendaftar:{" "}
                          <strong className="text-[#0F172A]">
                            {prov.owner_name}
                          </strong>{" "}
                          ({prov.owner_email})
                        </p>
                      </div>

                      <div className="grid gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <span className="font-semibold text-[#64748B]">
                            Kontak WhatsApp / HP
                          </span>
                          <p className="mt-0.5 flex items-center gap-1 font-bold text-[#0F172A] tabular-nums">
                            <Phone
                              className="h-3.5 w-3.5 text-[#047857]"
                              aria-hidden="true"
                            />
                            {prov.phone || "Belum diisi"}
                          </p>
                        </div>

                        <div>
                          <span className="font-semibold text-[#64748B]">
                            Estimasi Tarif
                          </span>
                          <p className="mt-0.5 font-bold text-[#0F172A] tabular-nums">
                            {prov.price_estimate}
                          </p>
                        </div>

                        <div>
                          <span className="font-semibold text-[#64748B]">
                            Pengalaman & Wilayah
                          </span>
                          <p className="mt-0.5 flex items-center gap-1 font-bold text-[#0F172A] tabular-nums">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-[#047857]"
                              aria-hidden="true"
                            />
                            Kec. {prov.district}, {prov.city}
                            {prov.experience_years > 0 &&
                              ` (${prov.experience_years} thn)`}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-sm text-[#475569]">
                        <p>{prov.description}</p>
                        {prov.service_area_note && (
                          <p className="text-xs text-[#64748B]">
                            <strong>Jam / Area Layanan:</strong>{" "}
                            {prov.service_area_note}
                          </p>
                        )}
                      </div>

                      {/* Verification Photos if uploaded */}
                      {(prov.id_card_photo_url || prov.portfolio_photo_url) && (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {prov.id_card_photo_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewPhoto({
                                  url: prov.id_card_photo_url!,
                                  title: `Foto Identitas — ${prov.business_name}`,
                                })
                              }
                              className="group flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 pr-3 text-left transition-colors hover:border-[#047857]"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={prov.id_card_photo_url}
                                alt="Thumbnail foto identitas"
                                className="h-12 w-16 rounded-lg object-cover"
                              />
                              <span>
                                <span className="block text-xs font-bold text-[#0F172A]">
                                  Foto Identitas
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                                  <Eye className="h-3 w-3" />
                                  Perbesar
                                </span>
                              </span>
                            </button>
                          )}

                          {prov.portfolio_photo_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewPhoto({
                                  url: prov.portfolio_photo_url!,
                                  title: `Foto Peralatan / Portofolio — ${prov.business_name}`,
                                })
                              }
                              className="group flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 pr-3 text-left transition-colors hover:border-[#047857]"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={prov.portfolio_photo_url}
                                alt="Thumbnail foto peralatan"
                                className="h-12 w-16 rounded-lg object-cover"
                              />
                              <span>
                                <span className="block text-xs font-bold text-[#0F172A]">
                                  Foto Peralatan
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                                  <Eye className="h-3 w-3" />
                                  Perbesar
                                </span>
                              </span>
                            </button>
                          )}
                        </div>
                      )}

                      {prov.status === "rejected" && prov.rejection_reason && (
                        <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
                          <strong>Alasan penolakan sebelumnya:</strong>{" "}
                          {prov.rejection_reason}
                        </div>
                      )}
                    </div>

                    {/* Approve / Reject Action Panel */}
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:w-52 lg:flex-col">
                      <motion.button
                        type="button"
                        data-testid="approve-provider-btn"
                        whileTap={{ scale: 0.98 }}
                        transition={SPRING_TACTILE}
                        disabled={busyId === prov.id}
                        onClick={() =>
                          void updateProviderStatus(prov.id, "active")
                        }
                        className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                      >
                        {busyId === prov.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        )}
                        Terima & Aktifkan
                      </motion.button>

                      {prov.status === "pending" && (
                        <motion.button
                          type="button"
                          data-testid="reject-provider-btn"
                          whileTap={{ scale: 0.98 }}
                          transition={SPRING_TACTILE}
                          disabled={busyId === prov.id}
                          onClick={() => {
                            setRejectTarget(prov);
                            setRejectReason("");
                            setRejectModalError(null);
                          }}
                          className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-2.5 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70 disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Tolak Pendaftaran
                        </motion.button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL PROVIDERS DIRECTORY */}
      {activeTab === "providers" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={providerQuery}
                onChange={(e) => setProviderQuery(e.target.value)}
                placeholder="Cari nama usaha, pemilik, email, kategori, atau kecamatan..."
                aria-label="Cari penyedia jasa"
                className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-3 pl-10 text-base text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
              />
            </div>

            <select
              aria-label="Filter kategori jasa"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "all" | ServiceCategory)
              }
              className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
            >
              <option value="all">Semua Kategori</option>
              {OFFICIAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "active", label: "Aktif" },
                  { id: "pending", label: "Menunggu" },
                  { id: "rejected", label: "Ditolak" },
                  { id: "suspended", label: "Ditangguhkan" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProviderFilter(opt.id)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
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

          {filteredProviders.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
              Tidak ada penyedia jasa yang cocok dengan filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProviders.map((prov) => (
                <article
                  key={prov.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                        {prov.category}
                      </span>
                      <AccountStatusBadge status={prov.status} />
                      {prov.status === "active" && (
                        <AvailabilityBadge isAvailable={prov.is_available} />
                      )}
                    </div>

                    <h2 className="font-heading text-base font-bold text-[#0F172A]">
                      {prov.business_name}
                    </h2>

                    <p className="text-xs text-[#475569]">
                      Pemilik: {prov.owner_name} ({prov.owner_email}) • Kec.{" "}
                      {prov.district}, {prov.city}
                      {prov.phone ? ` • ${prov.phone}` : ""}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] tabular-nums">
                      <span>Tarif: {prov.price_estimate}</span>
                      <span>Order selesai: {prov.completed_count}</span>
                      <StarDisplay
                        rating={prov.rating_avg}
                        count={prov.review_count}
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {prov.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === prov.id}
                          onClick={() =>
                            void updateProviderStatus(prov.id, "active")
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Terima
                        </button>
                        <button
                          type="button"
                          disabled={busyId === prov.id}
                          onClick={() => {
                            setRejectTarget(prov);
                            setRejectReason("");
                            setRejectModalError(null);
                          }}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-2 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FECACA]/70 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Tolak
                        </button>
                      </>
                    )}

                    {prov.status === "active" && (
                      <button
                        type="button"
                        disabled={busyId === prov.id}
                        onClick={() =>
                          void updateProviderStatus(prov.id, "suspended")
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
                      >
                        {busyId === prov.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        )}
                        Tangguhkan
                      </button>
                    )}

                    {(prov.status === "suspended" ||
                      prov.status === "rejected") && (
                      <button
                        type="button"
                        disabled={busyId === prov.id}
                        onClick={() =>
                          void updateProviderStatus(prov.id, "active")
                        }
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
          )}
        </div>
      )}

      {/* TAB 3: CUSTOMER REPORTS */}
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
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#B91C1C]">
                          {REPORT_REASON_LABELS[rep.reason]}
                        </span>
                        {rep.is_resolved ? (
                          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                            Selesai
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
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
                          void setReportResolved(rep.id, !rep.is_resolved)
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
                            void updateProviderStatus(
                              rep.provider_id,
                              "suspended"
                            )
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
                            void updateProviderStatus(rep.provider_id, "active")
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

      {/* Reject Provider Modal (Bottom Sheet on Mobile, Dialog on Desktop) */}
      <AnimatePresence>
        {rejectTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
            data-lenis-prevent
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={STATE_TRANSITION}
              className="w-full max-w-lg rounded-t-3xl border border-[#E2E8F0] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl sm:p-6"
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1] sm:hidden"
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="reject-modal-title"
                    className="font-heading text-lg font-bold text-[#0F172A]"
                  >
                    Tolak Pendaftaran Penyedia Jasa
                  </h2>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Berikan alasan jelas kepada{" "}
                    <strong>{rejectTarget.business_name}</strong> agar pendaftar dapat memperbaiki datanya.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup dialog"
                  onClick={() => setRejectTarget(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {REJECTION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-left text-xs font-medium text-[#475569] transition-colors hover:border-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857]"
                    >
                      {preset.slice(0, 48)}...
                    </button>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="reject-reason-input"
                    className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
                  >
                    Catatan Penolakan (Wajib)
                  </label>
                  <textarea
                    id="reject-reason-input"
                    rows={3}
                    required
                    minLength={5}
                    maxLength={500}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Jelaskan bagian data yang perlu diperbaiki oleh penyedia jasa..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/20 sm:text-sm"
                  />
                </div>

                {rejectModalError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                  >
                    {rejectModalError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setRejectTarget(null)}
                    disabled={busyId === rejectTarget.id}
                    className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busyId === rejectTarget.id}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                  >
                    {busyId === rejectTarget.id && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Konfirmasi Penolakan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox Modal */}
      <AnimatePresence>
        {previewPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewPhoto.title}
            data-lenis-prevent
            onClick={() => setPreviewPhoto(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/75 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={STATE_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3">
                <h2 className="truncate font-heading text-sm font-bold text-[#0F172A]">
                  {previewPhoto.title}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup pratinjau foto"
                  onClick={() => setPreviewPhoto(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="bg-[#F8FAFC] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewPhoto.url}
                  alt={previewPhoto.title}
                  className="max-h-[70dvh] w-full rounded-xl object-contain"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
