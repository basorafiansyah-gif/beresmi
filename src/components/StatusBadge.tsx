import React from "react";
import type { ServiceRequestStatus } from "@/lib/types";

export function AvailabilityBadge({ isAvailable }: { isAvailable: boolean }) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
        <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
        Online
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#475569]">
      <span className="h-2 w-2 rounded-full bg-[#64748B]" aria-hidden="true" />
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
    <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C]">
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
      cls: "bg-[#FEF3C7] text-[#B45309]",
    },
    accepted: {
      label: "Diterima • Chat Aktif",
      cls: "bg-[#DCFCE7] text-[#15803D]",
    },
    completed: {
      label: "Selesai",
      cls: "bg-[#F0FDFA] text-[#0F766E]",
    },
    no_provider_available: {
      label: "Tidak Ada Mitra",
      cls: "bg-[#FEE2E2] text-[#B91C1C]",
    },
    cancelled: {
      label: "Dibatalkan",
      cls: "bg-[#F1F5F9] text-[#475569]",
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
