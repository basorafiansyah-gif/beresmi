"use client";

import dynamic from "next/dynamic";

const DynamicLeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#475569]">
      Memuat peta OpenStreetMap...
    </div>
  ),
});

export default DynamicLeafletMap;
