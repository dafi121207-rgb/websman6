import Link from "next/link";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui";
import AbsensiManager from "./AbsensiManager";
import { signMediaReferences } from "@/lib/supabase-storage";
import { normalizeAttendanceMode } from "@/lib/attendance-shared";

export const dynamic = "force-dynamic";

export default async function GuruAbsensi() {
  const session = await getSession();
  if (!session) redirect("/login?next=/guru/absensi");
  if (session.role === "ADMIN") redirect("/admin/presensi");

  const [sessions, students, locations, setting] = await Promise.all([
    prisma.attendanceSession.findMany({
      orderBy: { date: "desc" },
      take: 10,
      include: {
        attendances: {
          include: { user: { select: { id: true, name: true, kelas: true, identifier: true } } },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "SISWA" },
      orderBy: [{ kelas: "asc" }, { name: "asc" }],
      select: { id: true, name: true, identifier: true, kelas: true },
    }),
    prisma.attendanceLocation.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.attendanceSetting.findUnique({ where: { id: "default" } }),
  ]);
  const photoUrls = await signMediaReferences(
    sessions.flatMap((session) =>
      session.attendances.map((attendance) => attendance.photoProof),
    ),
  );
  let photoIndex = 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge tone="slate">Presensi Lapangan &amp; Kelas</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2 text-slate-900">
            Monitor &amp; Kontrol Presensi Digital
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Buka sesi presensi dengan tenggat waktu, pilih tempat dan metode QR atau koordinat + selfie, lalu pantau kehadiran siswa.
          </p>
        </div>
        <Link
          href="/guru/absensi/pengaturan"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <Settings size={16} /> Pengaturan Presensi
        </Link>
      </div>

      <AbsensiManager
        students={students}
        locations={locations.map((location) => ({
          id: location.id,
          name: location.name,
          latitude: location.latitude,
          longitude: location.longitude,
          radiusMeters: location.radiusMeters,
        }))}
        defaultMode={normalizeAttendanceMode(setting?.defaultMode)}
        initialSessions={sessions.map((s) => ({
          id: s.id,
          title: s.title,
          kelas: s.kelas,
          isOpen: s.isOpen,
          date: s.date.toISOString(),
          deadline: s.deadline ? s.deadline.toISOString() : null,
          mode: s.mode === "QR" ? ("QR" as const) : ("GPS" as const),
          locationName: s.locationName,
          targetLat: s.targetLat,
          targetLng: s.targetLng,
          maxRadiusMeters: s.maxRadiusMeters,
          attendances: s.attendances.map((a) => ({
            id: a.id,
            userId: a.user.id,
            status: a.status,
            method: a.method,
            userLat: a.userLat,
            userLng: a.userLng,
            photoProof: photoUrls[photoIndex++],
            createdAt: a.createdAt.toISOString(),
            userName: a.user.name,
            userKelas: a.user.kelas,
            userIdentifier: a.user.identifier,
          })),
        }))}
      />
    </div>
  );
}
