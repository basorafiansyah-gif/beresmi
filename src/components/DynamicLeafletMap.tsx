"use client";

import dynamic from "next/dynamic";

const DynamicLeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] w-full items-center justify-center rounded-2xl border border-[#E7E5E4] bg-[#FAF8F5] text-sm text-[#57534E]">
      Memuat peta OpenStreetMap...
    </div>
  ),
});

export default DynamicLeafletMap;
