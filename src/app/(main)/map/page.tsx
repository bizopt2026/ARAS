"use client";

import dynamic from "next/dynamic";

// Leaflet은 window가 필요하므로 클라이언트에서만 불러온다.
const MapView = dynamic(() => import("@/components/map/MapView"), { ssr: false, loading: () => <p className="p-6 text-gray-500">지도를 불러오는 중…</p> });

export default function MapPage() {
  return <MapView />;
}
