"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  MapPin,
  Plus,
  QrCode,
  Settings,
  Timer,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Badge, DoubleBezel, PrimaryButton } from "@/components/ui";
import type { AttendanceLocationDTO, AttendanceMode } from "@/lib/attendance-shared";
import { sameClass } from "@/lib/attendance-shared";
import LocationMapPicker, { type LatLng } from "@/components/LocationMapPicker";
import QrPresencePanel from "./QrPresencePanel";

type StudentDTO = {
  id: string;
  name: string;
  identifier: string;
  kelas: string | null;
};

type Attd = {
  id: string;
  userId: string;
  status: string;
  method: string | null;
  userLat: number | null;
  userLng: number | null;
  photoProof: string | null;
  createdAt: string;
  userName: string;
  userKelas: string | null;
  userIdentifier?: string;
};

type SessionDTO = {
  id: string;
  title: string;
  kelas: string;
  isOpen: boolean;
  date: string;
  deadline: string | null;
  mode: AttendanceMode;
  locationName: string | null;
  targetLat: number | null;
  targetLng: number | null;
  maxRadiusMeters: number;
  attendances: Attd[];
};

function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function nextDefaultDeadline(): string {
  return toLocalInput(new Date(Date.now() + 30 * 60 * 1000));
}

function formatDeadline(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DeadlineEditor({
  session,
  onUpdated,
}: {
  session: SessionDTO;
  onUpdated: (session: SessionDTO) => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(() => toLocalInput(new Date(session.deadline ?? Date.now() + 30 * 60 * 1000)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const expired = session.deadline ? new Date(session.deadline).getTime() <= Date.now() : false;

  async function patchDeadline(iso: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/attendance/sessions/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deadline: iso }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Gagal memperbarui tenggat.");
      const nextDeadline: string | null = data.session?.deadline ?? null;
      setValue(toLocalInput(new Date(nextDeadline ?? Date.now() + 30 * 60 * 1000)));
      onUpdated({
        ...session,
        ...data.session,
        deadline: nextDeadline,
        attendances: session.attendances,
      });
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui tenggat.");
    } finally {
      setBusy(false);
    }
  }

  function extendFifteenMinutes() {
    const base = Math.max(
      Date.now(),
      session.deadline ? new Date(session.deadline).getTime() : 0,
    );
    void patchDeadline(new Date(base + 15 * 60 * 1000).toISOString());
  }

  function saveDeadline() {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      setError("Tenggat waktu tidak valid.");
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setError("Tenggat waktu harus di masa depan.");
      return;
    }
    void patchDeadline(parsed.toISOString());
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
          <Timer size={14} className="text-slate-400" />
          Tenggat: {session.deadline ? formatDeadline(session.deadline) : "Tanpa tenggat"}
        </span>
        {session.deadline && (
          <Badge tone={expired ? "rose" : "amber"}>{expired ? "Tenggat lewat" : "Aktif"}</Badge>
        )}
        <button
          type="button"
          onClick={extendFifteenMinutes}
          disabled={busy}
          className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
        >
          {busy ? "Menyimpan..." : "+15 menit"}
        </button>
        <button
          type="button"
          onClick={() => {
            setValue(toLocalInput(new Date(session.deadline ?? Date.now() + 30 * 60 * 1000)));
            setError(null);
            setOpen((current) => !current);
          }}
          disabled={busy}
          className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
        >
          {open ? "Tutup" : "Ubah tenggat"}
        </button>
      </div>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor={`deadline-${session.id}`} className="sr-only">
            Tenggat presensi {session.title}
          </label>
          <input
            id={`deadline-${session.id}`}
            type="datetime-local"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={saveDeadline}
            disabled={busy}
            className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            Simpan Tenggat
          </button>
        </div>
      )}
      {error && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{error}</p>}
    </div>
  );
}

export default function AbsensiManager({
  initialSessions,
  students,
  locations,
  defaultMode,
}: {
  initialSessions: SessionDTO[];
  students: StudentDTO[];
  locations: AttendanceLocationDTO[];
  defaultMode: AttendanceMode;
}) {
  const [sessions, setSessions] = useState(initialSessions);
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState<{
    title: string;
    kelas: string;
    mode: AttendanceMode;
    deadlineLocal: string;
    locationId: string;
    picked: LatLng | null;
    pickedName: string;
    pickedRadius: string;
    showMap: boolean;
  }>({
    title: "",
    kelas: "X-1",
    mode: defaultMode,
    deadlineLocal: "",
    locationId: locations[0]?.id ?? "",
    picked: null,
    pickedName: "",
    pickedRadius: "100",
    showMap: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(initialSessions[0]?.id ?? null);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<string | null>(null);

  function openCreateForm() {
    setForm({
      title: "",
      kelas: "X-1",
      mode: defaultMode,
      deadlineLocal: nextDefaultDeadline(),
      locationId: locations[0]?.id ?? "",
      picked: null,
      pickedName: "",
      pickedRadius: "100",
      showMap: false,
    });
    setError(null);
    setOpenModal(true);
  }

  function updateSession(next: SessionDTO) {
    setSessions((current) =>
      current.map((item) =>
        item.id === next.id ? { ...item, ...next, attendances: item.attendances } : item,
      ),
    );
  }

  async function create() {
    if (!form.title.trim()) {
      setError("Judul sesi presensi wajib diisi");
      return;
    }
    if (!form.kelas.trim()) {
      setError("Kelas wajib diisi");
      return;
    }
    const location = locations.find((item) => item.id === form.locationId);
    const pickedRadius = Number(form.pickedRadius);
    if (form.mode === "GPS" && !location && !form.picked) {
      setError("Pilih tempat kegiatan atau tandai titiknya di peta untuk presensi koordinat.");
      return;
    }
    if (form.mode === "GPS" && form.picked && (!Number.isFinite(pickedRadius) || pickedRadius < 10 || pickedRadius > 5000)) {
      setError("Radius titik peta harus antara 10 dan 5.000 meter.");
      return;
    }
    const deadlineDate = new Date(form.deadlineLocal);
    if (!form.deadlineLocal || Number.isNaN(deadlineDate.getTime())) {
      setError("Tenggat waktu wajib diisi dengan format yang benar.");
      return;
    }
    if (deadlineDate.getTime() <= Date.now()) {
      setError("Tenggat waktu harus di masa depan.");
      return;
    }

    const chosen = form.picked
      ? {
          name: form.pickedName.trim() || "Titik peta",
          lat: form.picked.lat,
          lng: form.picked.lng,
          radius: pickedRadius,
        }
      : location
        ? {
            name: location.name,
            lat: location.latitude,
            lng: location.longitude,
            radius: location.radiusMeters,
          }
        : null;

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/attendance/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          kelas: form.kelas.trim(),
          isOpen: true,
          mode: form.mode,
          deadline: deadlineDate.toISOString(),
          locationName: chosen?.name ?? null,
          targetLat: chosen?.lat ?? null,
          targetLng: chosen?.lng ?? null,
          maxRadiusMeters: chosen?.radius,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Gagal membuat sesi");

      const created = data.session;
      const nextSession: SessionDTO = {
        id: created.id,
        title: created.title,
        kelas: created.kelas,
        isOpen: created.isOpen,
        date: created.date,
        deadline: created.deadline ?? null,
        mode: created.mode === "QR" ? "QR" : "GPS",
        locationName: created.locationName ?? null,
        targetLat: created.targetLat ?? null,
        targetLng: created.targetLng ?? null,
        maxRadiusMeters: created.maxRadiusMeters,
        attendances: [],
      };
      setSessions((current) => [nextSession, ...current]);
      setOpenModal(false);
      setExpanded(nextSession.id);
      setActionError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error membuat sesi");
    } finally {
      setLoading(false);
    }
  }

  async function toggleOpen(s: SessionDTO) {
    setActionError(null);
    try {
      const res = await fetch(`/api/attendance/sessions/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !s.isOpen }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Gagal mengubah status sesi.");
      setSessions((current) =>
        current.map((item) =>
          item.id === s.id
            ? { ...item, ...data.session, deadline: data.session?.deadline ?? item.deadline, attendances: item.attendances }
            : item,
        ),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal mengubah status sesi.");
    }
  }

  async function setStudentStatus(sessionId: string, userId: string, status: string) {
    setUpdatingUser(`${sessionId}-${userId}`);
    setActionError(null);
    try {
      const res = await fetch("/api/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, userId, status }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? "Gagal memperbarui presensi manual.");
      setSessions((prev) =>
        prev.map((sess) => {
          if (sess.id !== sessionId) return sess;

          const existingIndex = sess.attendances.findIndex((a) => a.userId === userId);
          let updatedList = [...sess.attendances];

          if (status === "UNCHECK") {
            updatedList = updatedList.filter((a) => a.userId !== userId);
          } else if (existingIndex >= 0) {
            updatedList[existingIndex] = {
              ...updatedList[existingIndex],
              status,
            };
          } else {
            const studentObj = students.find((st) => st.id === userId);
            updatedList.push({
              id: data.attendance.id,
              userId,
              status,
              method: data.attendance.method ?? "MANUAL",
              userLat: null,
              userLng: null,
              photoProof: null,
              createdAt: new Date().toISOString(),
              userName: studentObj?.name ?? data.attendance.userName ?? "Siswa",
              userKelas: studentObj?.kelas ?? sess.kelas,
              userIdentifier: studentObj?.identifier,
            });
          }
          return { ...sess, attendances: updatedList };
        })
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal update presensi manual.");
    } finally {
      setUpdatingUser(null);
    }
  }

  async function deleteSession(id: string) {
    if (!confirm("Hapus sesi absensi ini beserta seluruh data kehadiran siswa di dalamnya?")) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/attendance/sessions/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSessions((ss) => ss.filter((x) => x.id !== id));
        if (expanded === id) setExpanded(null);
      } else {
        const data = await res.json().catch(() => null);
        setActionError(data?.error ?? "Gagal menghapus sesi.");
      }
    } catch {
      setActionError("Gagal menghapus sesi. Periksa koneksi internet.");
    }
  }

  async function markAllHadir(session: SessionDTO, classStudents: StudentDTO[]) {
    const missing = classStudents.filter(
      (student) => !session.attendances.some((attendance) => attendance.userId === student.id),
    );
    if (missing.length === 0) return;
    setMarkingAll(session.id);
    try {
      for (const student of missing) {
        await setStudentStatus(session.id, student.id, "HADIR");
      }
    } finally {
      setMarkingAll(null);
    }
  }

  const selectedLocation = locations.find((location) => location.id === form.locationId);

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      {!openModal ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <PrimaryButton icon={Plus} onClick={openCreateForm}>
            Buat Sesi Absensi Baru
          </PrimaryButton>
          <Link
            href="/guru/absensi/pengaturan"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <Settings size={16} /> Pengaturan Presensi
          </Link>
        </div>
      ) : (
        <DoubleBezel>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Buka Sesi Presensi Baru</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Isi judul, kelas, metode, dan tenggat. Tempat hanya wajib untuk metode koordinat.
              </p>
            </div>
            <button
              onClick={() => setOpenModal(false)}
              aria-label="Tutup formulir sesi"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {error && <p role="alert" className="mt-3 text-[13px] text-rose-600 font-medium">{error}</p>}

          {form.mode === "GPS" && locations.length === 0 && !form.picked && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-800 ring-1 ring-amber-200">
              Belum ada tempat tersimpan. Tandai titiknya langsung di peta di bawah, atau simpan tempat tetap di{" "}
              <Link href="/guru/absensi/pengaturan" className="font-bold underline">
                Pengaturan Presensi
              </Link>
              . Presensi QR tidak membutuhkan tempat.
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="session-title" className="text-xs font-semibold text-slate-600 block mb-1">Judul / Materi Pertemuan</label>
              <input
                id="session-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="mis. Presensi Praktik Atletik Lari 100m"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 outline-none text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="session-class" className="text-xs font-semibold text-slate-600 block mb-1">Target Kelas</label>
              <input
                id="session-class"
                value={form.kelas}
                onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                placeholder="mis. X-1"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 outline-none text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="session-location" className="text-xs font-semibold text-slate-600">
                  Tempat / Lokasi Kegiatan{" "}
                  {form.mode === "QR" && <span className="font-normal text-slate-400">(opsional)</span>}
                </label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, showMap: !form.showMap })}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50"
                >
                  <MapPin size={12} />
                  {form.showMap ? "Tutup peta" : form.picked ? "Ubah titik peta" : "Tandai di peta"}
                </button>
              </div>
              <select
                id="session-location"
                value={form.picked ? "__picked__" : form.locationId}
                onChange={(e) => {
                  if (e.target.value === "__picked__") return;
                  setForm({ ...form, locationId: e.target.value, picked: null });
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 outline-none text-sm focus:ring-2 focus:ring-blue-500"
              >
                {form.mode === "QR" && <option value="">Tanpa tempat (khusus QR)</option>}
                {locations.length === 0 && form.mode === "GPS" && <option value="">Belum ada tempat tersimpan</option>}
                {form.picked && <option value="__picked__">Titik dari peta</option>}
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name} (radius {Math.round(location.radiusMeters)} m)
                  </option>
                ))}
              </select>
              {selectedLocation && !form.picked && (
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  {selectedLocation.latitude}, {selectedLocation.longitude}
                </p>
              )}
              {form.showMap && (
                <div className="mt-2 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
                  <LocationMapPicker
                    value={form.picked}
                    radiusMeters={Number(form.pickedRadius) || 100}
                    heightClass="h-56"
                    onChange={(coords) => setForm((current) => ({ ...current, picked: coords }))}
                    onAddress={(address) =>
                      setForm((current) => ({
                        ...current,
                        pickedName: current.pickedName.trim() === "" ? address : current.pickedName,
                      }))
                    }
                  />
                  {form.picked && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <div>
                        <label htmlFor="picked-name" className="mb-1 block text-xs font-semibold text-slate-600">
                          Nama titik
                        </label>
                        <input
                          id="picked-name"
                          value={form.pickedName}
                          onChange={(e) => setForm({ ...form, pickedName: e.target.value })}
                          placeholder="mis. Lapangan Voli"
                          className="w-full rounded-xl bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="picked-radius" className="mb-1 block text-xs font-semibold text-slate-600">
                          Radius (meter)
                        </label>
                        <input
                          id="picked-radius"
                          value={form.pickedRadius}
                          onChange={(e) => setForm({ ...form, pickedRadius: e.target.value })}
                          inputMode="numeric"
                          className="w-full rounded-xl bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label htmlFor="session-deadline" className="text-xs font-semibold text-slate-600 block mb-1">Tenggat Waktu</label>
              <input
                id="session-deadline"
                type="datetime-local"
                value={form.deadlineLocal}
                onChange={(e) => setForm({ ...form, deadlineLocal: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 outline-none text-sm focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-[11px] text-slate-400">Bawaan 30 menit dari sekarang, bisa diubah.</p>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-1.5 text-xs font-semibold text-slate-600">Metode Presensi Sesi Ini</p>
            <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Metode presensi sesi">
              {(
                [
                  {
                    value: "GPS",
                    title: "Koordinat + Foto Selfie",
                    description: "Siswa check-in dalam radius tempat dan mengambil foto selfie langsung dari kamera.",
                    icon: MapPin,
                  },
                  {
                    value: "QR",
                    title: "QR Code",
                    description: "Guru menampilkan QR di layar, siswa memindainya dari halaman presensi. QR berganti tiap 30 detik.",
                    icon: QrCode,
                  },
                ] as const
              ).map((option) => {
                const Icon = option.icon;
                const active = form.mode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setForm({ ...form, mode: option.value })}
                    className={`rounded-2xl p-3.5 text-left ring-1 transition-colors cursor-pointer ${
                      active
                        ? "bg-blue-50/70 ring-2 ring-blue-600"
                        : "bg-slate-50 ring-slate-200 hover:bg-slate-100/70"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Icon size={16} className={active ? "text-blue-700" : "text-slate-500"} />
                        {option.title}
                      </span>
                      {active && <Check size={15} className="text-blue-700" />}
                    </span>
                    <span className="mt-1.5 block text-[11px] leading-relaxed text-slate-500">{option.description}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Metode bawaan mengikuti{" "}
              <Link href="/guru/absensi/pengaturan" className="font-semibold text-blue-600 hover:underline">
                Pengaturan Presensi
              </Link>
              . Kamu tetap bisa menggantinya untuk sesi ini.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Batal
            </button>
            <PrimaryButton onClick={create} disabled={loading}>
              {loading ? "Menyimpan..." : "Aktifkan Sesi Sekarang"}
            </PrimaryButton>
          </div>
        </DoubleBezel>
      )}

      {actionError && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Tutup pesan kesalahan" className="shrink-0 text-rose-500 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Sesi List */}
      <div className="space-y-3.5">
        {sessions.length === 0 && (
          <DoubleBezel>
            <p className="text-sm text-slate-500 text-center py-6">
              Belum ada sesi presensi yang dibuka. Klik tombol &ldquo;Buat Sesi Absensi Baru&rdquo; di atas.
            </p>
          </DoubleBezel>
        )}

        {sessions.map((s) => {
          const isExpanded = expanded === s.id;
          const classStudents = students.filter((st) => sameClass(st.kelas, s.kelas));
          const attendedCount = s.attendances.filter((a) => a.status === "HADIR").length;
          const hasMissingStudents = classStudents.some(
            (student) => !s.attendances.some((attendance) => attendance.userId === student.id),
          );

          return (
            <div key={s.id} className="glass-shell ring-1 ring-black/5 bg-white/70 shadow-sm transition">
              <div className="bezel-core p-5 bg-white/95">
                {/* Header Sesi */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold ring-1 ring-blue-200">
                        Kelas {s.kelas}
                      </span>
                      <Badge tone={s.mode === "QR" ? "blue" : "slate"}>
                        {s.mode === "QR" ? "QR Code" : "GPS + Selfie"}
                      </Badge>
                      <p className="font-extrabold text-slate-900 text-base leading-snug">{s.title}</p>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} />
                        {new Date(s.date).toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={13} />
                        {s.locationName ?? (s.mode === "QR" ? "Tanpa tempat (QR)" : "Lokasi kegiatan")}
                        {s.mode === "GPS" && s.targetLat != null && ` · radius ${Math.round(s.maxRadiusMeters)} m`}
                      </span>
                    </p>
                    <DeadlineEditor
                      session={s}
                      onUpdated={(next) => {
                        updateSession(next);
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Badge tone={s.isOpen ? "emerald" : "slate"}>
                      {s.isOpen ? "Sesi Dibuka" : "Ditutup"}
                    </Badge>
                    <button
                      onClick={() => toggleOpen(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        s.isOpen
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          : "bg-emerald-600 hover:bg-emerald-500 text-white"
                      }`}
                    >
                      {s.isOpen ? "Tutup Sesi" : "Buka Sesi"}
                    </button>
                    <button
                      onClick={() => deleteSession(s.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 ring-1 ring-rose-200 transition-colors cursor-pointer"
                    >
                      Hapus Sesi
                    </button>
                    <button
                      onClick={() => setExpanded(isExpanded ? null : s.id)}
                      aria-expanded={isExpanded}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm shadow-blue-500/20 cursor-pointer flex items-center gap-1.5"
                    >
                      <Users size={13} />
                      <span>{attendedCount} / {classStudents.length || s.attendances.length} Hadir</span>
                    </button>
                  </div>
                </div>

                {/* Expanded: QR Panel + Manual Checklist */}
                {isExpanded && (
                  <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                    {s.mode === "QR" && (
                      <QrPresencePanel sessionId={s.id} isOpen={s.isOpen} deadline={s.deadline} />
                    )}

                    {/* Control Banner */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/80 ring-1 ring-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <UserCheck size={15} className="text-blue-600" /> Kontrol Presensi Guru Langsung
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Tandai kehadiran siswa secara langsung di sini. Tombol cepat hanya mengisi siswa yang belum punya catatan presensi.
                        </p>
                      </div>
                      <button
                        onClick={() => markAllHadir(s, classStudents)}
                        disabled={markingAll === s.id || !hasMissingStudents}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        <Check size={14} /> {markingAll === s.id ? "Menandai..." : "Tandai Semua Hadir"}
                      </button>
                    </div>

                    {/* Students List with Status Badges */}
                    <div className="divide-y divide-slate-100">
                      {classStudents.length === 0 && (
                        <p className="py-4 text-xs text-slate-400 text-center">
                          Tidak ada siswa yang terdaftar di kelas {s.kelas}.
                        </p>
                      )}

                      {classStudents.map((st) => {
                        const att = s.attendances.find((a) => a.userId === st.id);
                        const currentStatus = att?.status ?? "BELUM";
                        const isUpdating = updatingUser === `${s.id}-${st.id}`;

                        return (
                          <div
                            key={st.id}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/50 px-2 rounded-xl transition"
                          >
                            <div className="flex items-center gap-3">
                              {/* Quick Hadir Toggle Checkbox */}
                              <button
                                disabled={isUpdating}
                                onClick={() =>
                                  setStudentStatus(s.id, st.id, currentStatus === "HADIR" ? "UNCHECK" : "HADIR")
                                }
                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                                  currentStatus === "HADIR"
                                    ? "bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-600"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-400 ring-1 ring-slate-200"
                                }`}
                                title="Klik untuk cepat tandai Hadir"
                                aria-label={`${currentStatus === "HADIR" ? "Batalkan hadir" : "Tandai hadir"} ${st.name}`}
                              >
                                {currentStatus === "HADIR" ? <Check size={16} /> : <span className="text-xs">○</span>}
                              </button>

                              <div>
                                <p className="text-sm font-bold text-slate-800 leading-snug">{st.name}</p>
                                <p className="text-[11px] text-slate-400 font-mono">
                                  NISN: {st.identifier}
                                  {att?.method && (
                                    <span>
                                      {" "}· via{" "}
                                      {att.method === "GPS"
                                        ? "GPS + Selfie"
                                        : att.method === "QR"
                                        ? "QR"
                                        : att.method === "MANUAL"
                                        ? "Manual"
                                        : att.method}
                                    </span>
                                  )}
                                  {att?.createdAt && (
                                    <span>
                                      {" "}· Dicatat:{" "}
                                      {new Date(att.createdAt).toLocaleTimeString("id-ID", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            {/* Status Selector Pills */}
                            <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-center">
                              {att?.photoProof && (
                                <a
                                  href={att.photoProof}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-blue-600 font-semibold underline mr-1"
                                >
                                  Foto Selfie
                                </a>
                              )}
                              {(["HADIR", "IZIN", "SAKIT", "ALPA"] as const).map((stat) => (
                                <button
                                  key={stat}
                                  disabled={isUpdating}
                                  onClick={() => setStudentStatus(s.id, st.id, stat)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                    currentStatus === stat
                                      ? stat === "HADIR"
                                        ? "bg-emerald-600 text-white"
                                        : stat === "IZIN"
                                        ? "bg-amber-600 text-white"
                                        : stat === "SAKIT"
                                        ? "bg-blue-600 text-white"
                                        : "bg-rose-600 text-white"
                                      : "bg-slate-100 hover:bg-slate-200 text-slate-500"
                                  }`}
                                >
                                  {stat}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
