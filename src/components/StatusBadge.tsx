import React from "react";
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { ProviderStatus, ServiceRequestStatus } from "@/lib/types";

export function AvailabilityBadge({ isAvailable }: { isAvailable: boolean }) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857]">
        <span
          className="h-2 w-2 rounded-full bg-[#10B981]"
          aria-hidden="true"
        />
        Online
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#475569]">
      <span
        className="h-2 w-2 rounded-full bg-[#64748B]"
        aria-hidden="true"
      />
      Offline
    </span>
  );
}

export function AccountStatusBadge({ status }: { status: ProviderStatus }) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Aktif
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Menunggu Verifikasi
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C]">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Ditolak
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C]">
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
      Ditangguhkan
    </span>
  );
}

export function RequestStatusBadge({
  status,
}: {
  status: ServiceRequestStatus;
}) {
  const styles: Record<ServiceRequestStatus, { label: string; cls: string }> = {
    searching: {
      label: "Menunggu Konfirmasi",
      cls: "border border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]",
    },
    accepted: {
      label: "Diterima • Chat Aktif",
      cls: "border border-[#D1FAE5] bg-[#ECFDF5] text-[#047857]",
    },
    completed: {
      label: "Selesai",
      cls: "border border-[#A7F3D0] bg-[#F0FDF4] text-[#065F46]",
    },
    no_provider_available: {
      label: "Tidak Ada Mitra",
      cls: "border border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]",
    },
    cancelled: {
      label: "Dibatalkan",
      cls: "border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]",
    },
  };

  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
