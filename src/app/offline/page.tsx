"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFEDD5] text-[#EA580C]">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-heading text-xl font-bold text-[#1C1917]">
        Anda Sedang Offline
      </h1>
      <p className="mt-2 text-sm text-[#57534E]">
        Koneksi internet Anda terputus. Beresmi membutuhkan koneksi internet aktif untuk melakukan pencocokan real-time dan chat.
      </p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#C2410C]"
        >
          <RefreshCw className="h-4 w-4" />
          Muat Ulang
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E7E5E4] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAF8F5]"
        >
          Ke Beranda
        </Link>
      </div>
    </div>
  );
}
