import React from "react";
import type { ServiceRequestStatus } from "@/lib/types";

export function AvailabilityBadge({ isAvailable }: { isAvailable: boolean }) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
        <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
        Online
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F4] px-2.5 py-1 text-xs font-semibold text-[#57534E]">
      <span className="h-2 w-2 rounded-full bg-[#78716C]" aria-hidden="true" />
      Offline
    </span>
  );
}

export function AccountStatusBadge({
  status,
}: {
  status: "active" | "suspended";
}) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
        Aktif
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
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
      label: "Mencari Mitra",
      cls: "bg-[#FFEDD5] text-[#C2410C]",
    },
    accepted: {
      label: "Diterima • Chat Aktif",
      cls: "bg-[#DCFCE7] text-[#15803D]",
    },
    completed: {
      label: "Selesai",
      cls: "bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]",
    },
    no_provider_available: {
      label: "Tidak Ada Mitra",
      cls: "bg-[#FEE2E2] text-[#DC2626]",
    },
    cancelled: {
      label: "Dibatalkan",
      cls: "bg-[#F5F5F4] text-[#57534E]",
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
