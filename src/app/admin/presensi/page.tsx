import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarClock, Info, MapPin, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { normalizeAttendanceMode } from "@/lib/attendance-shared";
import { Badge, DoubleBezel } from "@/components/ui";
import PengaturanPresensi from "@/app/guru/absensi/pengaturan/PengaturanPresensi";

export const dynamic = "force-dynamic";

export default async function AdminPresensiPage() {
  const admin = await requireRole(["ADMIN"]);
  if (!admin) redirect("/login?next=/admin/presensi");

  const [setting, locations, sessions] = await Promise.all([
    prisma.attendanceSetting.findUnique({ where: { id: "default" } }),
    prisma.attendanceLocation.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.attendanceSession.findMany({
      orderBy: { date: "desc" },
      take: 10,
      select: {
        id: true,
        title: true,
        kelas: true,
        mode: true,
        date: true,
        deadline: true,
        isOpen: true,
        locationName: true,
        _count: { select: { attendances: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <Badge tone="slate">Ruang admin / Presensi</Badge>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Pengaturan Presensi Sekolah
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Admin mengatur metode bawaan dan daftar tempat sekolah, lalu memantau sesi yang dibuka guru. Pembukaan sesi
          tetap dilakukan guru agar tercatat sebagai penanggung jawab kelas.
        </p>
      </div>

      <DoubleBezel>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
            <Info size={18} />
          </div>
          <div className="text-sm text-slate-600">
            <p className="font-bold text-slate-900">Kenapa admin bisa mengatur presensi?</p>
            <p className="mt-1 leading-relaxed">
              Supaya titik lokasi sekolah dan metode bawaan cukup diurus sekali oleh admin, tanpa setiap guru harus
              membuat ulang. Admin tidak bisa membuka sesi, menampilkan QR, atau mengubah kehadiran siswa.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck size={14} /> Kelola metode &amp; tempat
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-slate-600 ring-1 ring-slate-200">
            <MapPin size={14} /> Pantau sesi (baca saja)
          </span>
        </div>
      </DoubleBezel>

      <PengaturanPresensi
        initialMode={normalizeAttendanceMode(setting?.defaultMode)}
        initialLocations={locations.map((location) => ({
          id: location.id,
          name: location.name,
          address: location.address,
          latitude: location.latitude,
          longitude: location.longitude,
          radiusMeters: location.radiusMeters,
        }))}
      />

      <DoubleBezel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold tracking-tight text-slate-900">Sesi Presensi Terbaru</h2>
          <Link
            href="/guru/absensi"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            Lihat halaman guru <ArrowUpRight size={14} />
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-500">Daftar ini hanya untuk pemantauan. Perubahan dilakukan oleh guru.</p>

        <div className="mt-4 space-y-2">
          {sessions.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Belum ada sesi presensi.
            </p>
          )}
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex flex-col gap-2 rounded-xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">{session.title}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock size={12} /> {session.date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                  <span>Kelas {session.kelas}</span>
                  <span>{session.mode === "QR" ? "QR" : "Koordinat + selfie"}</span>
                  <span>{session.locationName ?? "Tanpa tempat"}</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                <Badge tone={session.isOpen ? "blue" : "slate"}>{session.isOpen ? "Buka" : "Tutup"}</Badge>
                <span className="text-slate-500">{session._count.attendances} hadir</span>
              </div>
            </div>
          ))}
        </div>
      </DoubleBezel>
    </div>
  );
}
