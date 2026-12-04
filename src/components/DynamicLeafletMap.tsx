"use client";

import dynamic from "next/dynamic";

const DynamicLeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] w-full items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-[#F1F5F9] text-sm text-[#475569]">
      Memuat peta OpenStreetMap...
    </div>
  ),
});

export default DynamicLeafletMap;
