"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import clsx from "clsx";
import { CODES } from "@/config/codes";

type SitePoint = { id: number; name: string; address: string; lat: number; lng: number; status: string; bm: string; hq: string; projectName: string; pmName: string };

const STATUS_COLOR: Record<string, string> = { 공사전: "#9aa3ae", 공사중: "#e5484d", 공사후: "#1f6fe5" };

const LAYERS = {
  기본: { url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: "&copy; OpenStreetMap contributors" },
  위성: { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attribution: "Tiles &copy; Esri" },
} as const;

function icon(p: SitePoint) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return L.divIcon({
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<span data-bm="${esc(p.bm)}" data-status="${esc(p.status)}" style="display:block;width:18px;height:18px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);background:${STATUS_COLOR[p.status] ?? "#555"}"></span>`,
  });
}

export default function MapView() {
  const [points, setPoints] = useState<SitePoint[]>([]);
  const [bm, setBm] = useState("");
  const [hq, setHq] = useState("");
  const [status, setStatus] = useState("");
  const [layer, setLayer] = useState<keyof typeof LAYERS>("기본");

  useEffect(() => {
    fetch("/api/map")
      .then((r) => r.json())
      .then(setPoints);
  }, []);

  const shown = useMemo(() => points.filter((p) => (!bm || p.bm === bm) && (!hq || p.hq === hq) && (!status || p.status === status)), [points, bm, hq, status]);

  const sel = "h-9 rounded-md border border-line bg-white px-2 text-[13px] shadow-sm";
  return (
    <div className="relative h-[calc(100vh-28px-56px-48px)] overflow-hidden rounded-xl">
      <MapContainer center={[36.4, 127.6]} zoom={7} className="h-full w-full" scrollWheelZoom>
        <TileLayer key={layer} url={LAYERS[layer].url} attribution={LAYERS[layer].attribution} />
        {shown.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p)}>
            <Popup>
              <dl className="grid grid-cols-[64px_1fr] gap-y-0.5 text-[12.5px]">
                <dt className="text-gray-500">프로젝트</dt>
                <dd className="font-bold">{p.projectName}</dd>
                <dt className="text-gray-500">사업장</dt>
                <dd>{p.name}</dd>
                <dt className="text-gray-500">주소</dt>
                <dd>{p.address}</dd>
                <dt className="text-gray-500">PM</dt>
                <dd>{p.pmName}</dd>
                <dt className="text-gray-500">상태</dt>
                <dd>{p.status}</dd>
              </dl>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="absolute top-3 left-14 z-[500] flex flex-wrap items-center gap-2">
        <select aria-label="BM" className={sel} value={bm} onChange={(e) => setBm(e.target.value)}>
          <option value="">BM 전체</option>
          {CODES.BM.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select aria-label="조직" className={sel} value={hq} onChange={(e) => setHq(e.target.value)}>
          <option value="">조직 전체</option>
          {CODES.HQ.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select aria-label="사업장 상태" className={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">사업장 상태 전체</option>
          {CODES.SITE_STATUS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <span className="rounded-md bg-white/95 px-2.5 py-1.5 text-[13px] shadow-sm">
          표시 <b data-testid="marker-count">{shown.length}</b>개
        </span>
      </div>

      <div className="absolute top-3 right-3 z-[500] flex overflow-hidden rounded-md border border-line bg-white shadow-sm" role="group" aria-label="지도 레이어">
        {(Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((k) => (
          <button key={k} type="button" aria-pressed={layer === k} className={clsx("h-9 px-3 text-[13px]", layer === k ? "bg-brand text-white" : "hover:bg-gray-50")} onClick={() => setLayer(k)}>
            {k}
          </button>
        ))}
      </div>

      <div className="absolute bottom-3 left-3 z-[500] flex gap-3 rounded-md bg-white/95 px-3 py-1.5 text-[12px] shadow-sm">
        {CODES.SITE_STATUS.map((s) => (
          <span key={s} className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
