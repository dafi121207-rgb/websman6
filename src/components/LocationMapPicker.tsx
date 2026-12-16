"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, Search } from "lucide-react";
import "leaflet/dist/leaflet.css";

export type LatLng = { lat: number; lng: number };

type MapPickerProps = {
  value: LatLng | null;
  radiusMeters?: number;
  onChange: (coords: LatLng) => void;
  onAddress?: (address: string) => void;
  className?: string;
  heightClass?: string;
};

type LeafletModule = typeof import("leaflet");

const DEFAULT_CENTER: LatLng = { lat: -7.2278, lng: 107.9087 };

const PIN_ICON_HTML =
  '<div style="position:relative;width:30px;height:40px">' +
  '<div style="position:absolute;left:50%;top:0;transform:translateX(-50%);width:30px;height:30px;border-radius:999px;background:#2563eb;border:3px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,.35)"></div>' +
  '<div style="position:absolute;left:50%;top:24px;transform:translateX(-50%);width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:13px solid #2563eb"></div>' +
  "</div>";

export default function LocationMapPicker({
  value,
  radiusMeters = 100,
  onChange,
  onAddress,
  className = "",
  heightClass = "h-64",
}: MapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const circleRef = useRef<import("leaflet").Circle | null>(null);
  const changeRef = useRef(onChange);
  const addressRef = useRef(onAddress);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ label: string; lat: number; lng: number }>>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  changeRef.current = onChange;
  addressRef.current = onAddress;

  useEffect(() => {
    let disposed = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (disposed || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const start = value ?? DEFAULT_CENTER;
      const map = L.map(containerRef.current, {
        center: [start.lat, start.lng],
        zoom: value ? 17 : 15,
        zoomControl: true,
        scrollWheelZoom: false,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const icon = L.divIcon({
        className: "location-picker-pin",
        html: PIN_ICON_HTML,
        iconSize: [30, 40],
        iconAnchor: [15, 40],
      });

      const pin = L.marker([start.lat, start.lng], { icon, draggable: true }).addTo(map);
      const circle = L.circle([start.lat, start.lng], {
        radius: radiusMeters,
        color: "#2563eb",
        weight: 1.5,
        fillColor: "#3b82f6",
        fillOpacity: 0.12,
      }).addTo(map);

      markerRef.current = pin;
      circleRef.current = circle;
      mapRef.current = map;

      const setPoint = (lat: number, lng: number, lookup: boolean) => {
        pin.setLatLng([lat, lng]);
        circle.setLatLng([lat, lng]);
        changeRef.current({ lat, lng });
        if (lookup && addressRef.current) {
          void reverseGeocode(lat, lng).then((address) => {
            if (address) addressRef.current?.(address);
          });
        }
      };

      map.on("click", (event) => {
        setPoint(event.latlng.lat, event.latlng.lng, true);
      });
      pin.on("dragend", () => {
        const position = pin.getLatLng();
        circle.setLatLng(position);
        changeRef.current({ lat: position.lat, lng: position.lng });
      });

      setReady(true);
      setTimeout(() => map.invalidateSize(), 120);
    })();

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // Map is created once; position updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !value || !mapRef.current) return;
    const pin = markerRef.current;
    const circle = circleRef.current;
    if (!pin || !circle) return;
    const current = pin.getLatLng();
    if (Math.abs(current.lat - value.lat) < 0.0000005 && Math.abs(current.lng - value.lng) < 0.0000005) {
      return;
    }
    pin.setLatLng([value.lat, value.lng]);
    circle.setLatLng([value.lat, value.lng]);
    mapRef.current.flyTo([value.lat, value.lng], Math.max(mapRef.current.getZoom(), 16), {
      duration: 0.35,
    });
  }, [ready, value]);

  useEffect(() => {
    const circle = circleRef.current;
    if (circle) circle.setRadius(radiusMeters);
  }, [radiusMeters]);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 3) {
      setSearchError("Ketik minimal 3 huruf nama tempat.");
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const url =
        "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&accept-language=id&q=" +
        encodeURIComponent(term);
      const response = await fetch(url, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Pencarian tempat gagal.");
      const data = (await response.json()) as Array<{ display_name: string; lat: string; lon: string }>;
      const mapped = data.map((item) => ({
        label: item.display_name,
        lat: Number(item.lat),
        lng: Number(item.lon),
      }));
      setResults(mapped);
      if (mapped.length === 0) setSearchError("Tempat tidak ditemukan. Coba kata kunci lain atau geser pin di peta.");
    } catch {
      setSearchError("Pencarian tempat sedang tidak tersedia. Klik langsung di peta.");
    } finally {
      setSearching(false);
    }
  }

  function pickResult(result: { label: string; lat: number; lng: number }) {
    setResults([]);
    onChange({ lat: result.lat, lng: result.lng });
    onAddress?.(result.label);
    setQuery(result.label.split(",")[0] ?? result.label);
  }

  function useCurrentLocation() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Perangkat ini tidak mendukung pengambilan lokasi.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        setGeoError(`Gagal mengambil lokasi: ${error.message}.`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const active = value ?? DEFAULT_CENTER;

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <form onSubmit={search} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama tempat atau alamat"
              className="w-full rounded-xl bg-slate-50 py-2.5 pl-9 pr-3 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Cari tempat di peta"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {searching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Cari
          </button>
        </form>
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50 disabled:opacity-60"
        >
          {locating ? <Loader2 size={15} className="animate-spin" /> : <Crosshair size={15} />}
          Lokasi saya
        </button>
      </div>

      {results.length > 0 && (
        <ul className="max-h-44 overflow-auto rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {results.map((result) => (
            <li key={result.label + result.lat}>
              <button
                type="button"
                onClick={() => pickResult(result)}
                className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-blue-50"
              >
                <MapPin size={14} className="mt-0.5 shrink-0 text-blue-600" />
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={`relative isolate overflow-hidden rounded-2xl ring-1 ring-slate-200 ${heightClass}`}>
        <div ref={containerRef} className="h-full w-full" />
        <p className="pointer-events-none absolute bottom-2 left-2 z-[500] rounded-lg bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-600 shadow-sm">
          Klik peta atau geser pin untuk memilih titik
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        <span className="font-mono">
          {active.lat.toFixed(6)}, {active.lng.toFixed(6)}
        </span>
        <span>Lingkaran biru = area presensi ({Math.round(radiusMeters)} m).</span>
      </div>
      {searchError && <p className="text-xs font-medium text-amber-700">{searchError}</p>}
      {geoError && <p className="text-xs font-medium text-rose-600">{geoError}</p>}
    </div>
  );
}

async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=" +
      lat +
      "&lon=" +
      lng;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const data = (await response.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
