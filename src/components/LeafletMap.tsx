"use client";

import React, { useEffect, useRef } from "react";
import type L from "leaflet";

interface LeafletMapProps {
  latitude: number;
  longitude: number;
  mode: "picker" | "view";
  label?: string;
  heightClass?: string;
  onLocationChange?: (lat: number, lng: number) => void;
}

const PIN_SVG = `
<svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M17 2C8.716 2 2 8.716 2 17C2 28.25 17 42 17 42C17 42 32 28.25 32 17C32 8.716 25.284 2 17 2Z" fill="#0F766E" stroke="#FFFFFF" stroke-width="2.5"/>
  <circle cx="17" cy="17" r="6" fill="#FFFFFF"/>
</svg>
`;

export default function LeafletMap({
  latitude,
  longitude,
  mode,
  label,
  heightClass = "h-[280px]",
  onLocationChange,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onLocationChange);

  useEffect(() => {
    onChangeRef.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      // Clear stale leaflet id if hot-reloaded
      const el = containerRef.current as HTMLDivElement & {
        _leaflet_id?: number;
      };
      if (el._leaflet_id) {
        el._leaflet_id = undefined;
      }

      const map = leaflet.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: mode === "picker" ? 14 : 15,
        scrollWheelZoom: mode === "picker",
      });

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        })
        .addTo(map);

      const pinIcon = leaflet.divIcon({
        html: PIN_SVG,
        className: "beresin-pin-wrapper",
        iconSize: [34, 44],
        iconAnchor: [17, 42],
        popupAnchor: [0, -38],
      });

      const marker = leaflet
        .marker([latitude, longitude], {
          icon: pinIcon,
          draggable: mode === "picker",
        })
        .addTo(map);

      if (mode === "view" && label) {
        const popupEl = document.createElement("span");
        popupEl.className = "font-semibold text-[#0F172A]";
        popupEl.textContent = label;
        marker.bindPopup(popupEl);
      }

      if (mode === "picker") {
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current?.(
            Number(pos.lat.toFixed(6)),
            Number(pos.lng.toFixed(6))
          );
        });

        map.on("click", (e: L.LeafletMouseEvent) => {
          marker.setLatLng(e.latlng);
          onChangeRef.current?.(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6))
          );
        });
      }

      mapRef.current = map;
      markerRef.current = marker;

      setTimeout(() => {
        if (!cancelled) {
          map.invalidateSize();
        }
      }, 150);
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
    // Initialize map once per mount/mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    const diff =
      Math.abs(current.lat - latitude) + Math.abs(current.lng - longitude);
    if (diff > 0.00001) {
      markerRef.current.setLatLng([latitude, longitude]);
      mapRef.current.setView([latitude, longitude], mapRef.current.getZoom(), {
        animate: true,
      });
    }
  }, [latitude, longitude]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-[#E2E8F0] ${heightClass}`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label={
          mode === "picker"
            ? "Peta OpenStreetMap untuk memilih titik lokasi usaha"
            : "Peta mini lokasi penyedia jasa"
        }
      />
    </div>
  );
}
