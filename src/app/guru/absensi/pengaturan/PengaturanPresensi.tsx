"use client";

import { useState } from "react";
import { Check, CheckCircle2, Crosshair, MapPin, Pencil, Plus, QrCode, Save, Trash2, X } from "lucide-react";
import { Badge, DoubleBezel, PrimaryButton } from "@/components/ui";
import type { AttendanceLocationDTO, AttendanceMode } from "@/lib/attendance-shared";

type LocationForm = {
  name: string;
  latitude: string;
  longitude: string;
  radiusMeters: string;
};

const EMPTY_FORM: LocationForm = { name: "", latitude: "", longitude: "", radiusMeters: "100" };

export default function PengaturanPresensi({
  initialMode,
  initialLocations,
}: {
  initialMode: AttendanceMode;
  initialLocations: AttendanceLocationDTO[];
}) {
  const [mode, setMode] = useState<AttendanceMode>(initialMode);
  const [savedMode, setSavedMode] = useState<AttendanceMode>(initialMode);
  const [savingMode, setSavingMode] = useState(false);
  const [modeMessage, setModeMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [locations, setLocations] = useState<AttendanceLocationDTO[]>(initialLocations);
  const [form, setForm] = useState<LocationForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationMessage, setLocationMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [locating, setLocating] = useState(false);

  async function saveMode() {
    setSavingMode(true);
    setModeMessage(null);
    try {
      const response = await fetch("/api/attendance/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultMode: mode }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Gagal menyimpan metode bawaan.");
      const nextMode = data.defaultMode as AttendanceMode;
      setSavedMode(nextMode);
      setMode(nextMode);
      setModeMessage({ ok: true, text: "Metode bawaan tersimpan. Sesi baru akan memakai metode ini." });
    } catch (error) {
      setModeMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Gagal menyimpan metode bawaan.",
      });
    } finally {
      setSavingMode(false);
    }
  }

  function useCurrentLocation() {
    setLocating(true);
    setLocationMessage(null);
    if (!navigator.geolocation) {
      setLocating(false);
      setLocationMessage({ ok: false, text: "Perangkat ini tidak mendukung pengambilan lokasi." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({
          ...current,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setLocating(false);
        setLocationMessage({ ok: true, text: "Koordinat lokasi saat ini sudah diisi. Periksa kembali sebelum menyimpan." });
      },
      (error) => {
        setLocating(false);
        setLocationMessage({
          ok: false,
          text: `Gagal mengambil lokasi: ${error.message}. Pastikan izin lokasi aktif.`,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(location: AttendanceLocationDTO) {
    setEditingId(location.id);
    setForm({
      name: location.name,
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      radiusMeters: String(location.radiusMeters),
    });
    setLocationMessage(null);
  }

  async function submitLocation() {
    setLocationMessage(null);
    const name = form.name.trim();
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    const radiusMeters = Number(form.radiusMeters);

    if (!name) {
      setLocationMessage({ ok: false, text: "Nama tempat wajib diisi." });
      return;
    }
    if (form.latitude.trim() === "" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      setLocationMessage({ ok: false, text: "Lintang harus berupa angka antara -90 dan 90." });
      return;
    }
    if (form.longitude.trim() === "" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setLocationMessage({ ok: false, text: "Bujur harus berupa angka antara -180 dan 180." });
      return;
    }
    if (!Number.isFinite(radiusMeters) || radiusMeters < 10 || radiusMeters > 5000) {
      setLocationMessage({ ok: false, text: "Radius harus antara 10 dan 5.000 meter." });
      return;
    }

    setSavingLocation(true);
    try {
      const response = await fetch(
        editingId ? `/api/attendance/locations/${editingId}` : "/api/attendance/locations",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, latitude, longitude, radiusMeters }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Gagal menyimpan tempat.");
      const saved = data.location as AttendanceLocationDTO;
      setLocations((current) =>
        editingId ? current.map((location) => (location.id === editingId ? saved : location)) : [...current, saved],
      );
      setLocationMessage({
        ok: true,
        text: editingId ? "Perubahan tempat tersimpan." : "Tempat baru ditambahkan dan siap dipilih saat membuat sesi.",
      });
      resetForm();
    } catch (error) {
      setLocationMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Gagal menyimpan tempat.",
      });
    } finally {
      setSavingLocation(false);
    }
  }

  async function removeLocation(location: AttendanceLocationDTO) {
    const confirmed = confirm(
      `Hapus tempat "${location.name}"? Sesi presensi lama tetap menyimpan nama dan koordinat tempat ini.`,
    );
    if (!confirmed) return;
    setLocationMessage(null);
    try {
      const response = await fetch(`/api/attendance/locations/${location.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Gagal menghapus tempat.");
      setLocations((current) => current.filter((item) => item.id !== location.id));
      if (editingId === location.id) resetForm();
      setLocationMessage({ ok: true, text: "Tempat dihapus dari daftar." });
    } catch (error) {
      setLocationMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Gagal menghapus tempat.",
      });
    }
  }

  const modeCards: Array<{
    value: AttendanceMode;
    title: string;
    description: string;
    icon: typeof MapPin;
  }> = [
    {
      value: "GPS",
      title: "Koordinat + Foto Selfie",
      description: "Siswa harus berada dalam radius tempat kegiatan dan mengambil foto selfie langsung dari kamera.",
      icon: MapPin,
    },
    {
      value: "QR",
      title: "QR Code",
      description: "Guru menampilkan QR di layar, siswa memindainya dari halaman presensi. QR berganti otomatis setiap 30 detik.",
      icon: QrCode,
    },
  ];

  return (
    <div className="space-y-4">
      <DoubleBezel>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <h2 className="font-extrabold tracking-tight text-slate-900">Metode Presensi Bawaan</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Metode ini otomatis terpilih saat guru membuat sesi presensi baru. Metode tetap bisa diganti per sesi.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Metode presensi bawaan">
          {modeCards.map((card) => {
            const Icon = card.icon;
            const selected = mode === card.value;
            return (
              <button
                key={card.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setMode(card.value);
                  setModeMessage(null);
                }}
                className={`rounded-2xl p-4 text-left ring-1 transition-colors cursor-pointer ${
                  selected
                    ? "bg-blue-50/70 ring-2 ring-blue-600"
                    : "bg-slate-50 ring-slate-200 hover:bg-slate-100/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Icon size={17} className={selected ? "text-blue-700" : "text-slate-500"} />
                    {card.title}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ring-1 ${
                      selected ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-transparent ring-slate-300"
                    }`}
                    aria-hidden="true"
                  >
                    <Check size={12} />
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{card.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PrimaryButton icon={Save} onClick={saveMode} disabled={savingMode || mode === savedMode}>
            {savingMode ? "Menyimpan..." : "Simpan Metode"}
          </PrimaryButton>
          {modeMessage && (
            <p
              role="status"
              className={`text-xs font-semibold ${modeMessage.ok ? "text-emerald-700" : "text-rose-700"}`}
            >
              {modeMessage.text}
            </p>
          )}
        </div>
      </DoubleBezel>

      <DoubleBezel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <MapPin size={19} />
            </div>
            <div>
              <h2 className="font-extrabold tracking-tight text-slate-900">Tempat &amp; Lokasi Kegiatan</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Simpan tempat yang sering dipakai, lengkap dengan titik koordinat dan radius presensi. Guru tinggal memilihnya saat membuat sesi.
              </p>
            </div>
          </div>
          <Badge tone="slate">{locations.length} tempat</Badge>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {editingId ? "Ubah Tempat" : "Tambah Tempat Baru"}
            </p>
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={locating}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50 disabled:opacity-60 cursor-pointer"
            >
              <Crosshair size={14} /> {locating ? "Mendeteksi lokasi..." : "Gunakan Lokasi Saat Ini"}
            </button>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="location-name" className="mb-1 block text-xs font-semibold text-slate-600">
                Nama Tempat / Kegiatan
              </label>
              <input
                id="location-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="mis. Lapangan Utama, Aula Sekolah, Lapangan Voli"
                maxLength={120}
                className="w-full rounded-xl bg-white px-4 py-2.5 text-sm text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="location-lat" className="mb-1 block text-xs font-semibold text-slate-600">
                Lintang (Latitude)
              </label>
              <input
                id="location-lat"
                value={form.latitude}
                onChange={(event) => setForm({ ...form, latitude: event.target.value })}
                inputMode="decimal"
                placeholder="mis. -7.227800"
                className="w-full rounded-xl bg-white px-4 py-2.5 font-mono text-sm text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="location-lng" className="mb-1 block text-xs font-semibold text-slate-600">
                Bujur (Longitude)
              </label>
              <input
                id="location-lng"
                value={form.longitude}
                onChange={(event) => setForm({ ...form, longitude: event.target.value })}
                inputMode="decimal"
                placeholder="mis. 107.908700"
                className="w-full rounded-xl bg-white px-4 py-2.5 font-mono text-sm text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="location-radius" className="mb-1 block text-xs font-semibold text-slate-600">
                Radius Presensi (meter)
              </label>
              <input
                id="location-radius"
                value={form.radiusMeters}
                onChange={(event) => setForm({ ...form, radiusMeters: event.target.value })}
                inputMode="numeric"
                placeholder="100"
                className="w-full rounded-xl bg-white px-4 py-2.5 text-sm text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-[11px] text-slate-400">Antara 10 dan 5.000 meter dari titik tempat.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <PrimaryButton
              icon={editingId ? Save : Plus}
              onClick={submitLocation}
              disabled={savingLocation}
            >
              {savingLocation ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Tempat"}
            </PrimaryButton>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X size={15} /> Batal Ubah
              </button>
            )}
          </div>
          {locationMessage && (
            <p
              role="status"
              className={`mt-3 text-xs font-semibold ${locationMessage.ok ? "text-emerald-700" : "text-rose-700"}`}
            >
              {locationMessage.text}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          {locations.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
              Belum ada tempat tersimpan. Tambahkan minimal satu tempat agar guru bisa membuat sesi presensi.
            </p>
          )}
          {locations.map((location) => (
            <div
              key={location.id}
              className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{location.name}</p>
                  <Badge tone="blue">Radius {Math.round(location.radiusMeters)} m</Badge>
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {location.latitude}, {location.longitude}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(location)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <Pencil size={13} /> Ubah
                </button>
                <button
                  type="button"
                  onClick={() => removeLocation(location)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 size={13} /> Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </DoubleBezel>
    </div>
  );
}
