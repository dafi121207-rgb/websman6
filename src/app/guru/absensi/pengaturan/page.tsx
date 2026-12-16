import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { normalizeAttendanceMode } from "@/lib/attendance-shared";
import PengaturanPresensi from "./PengaturanPresensi";

export const dynamic = "force-dynamic";

export default async function PengaturanPresensiPage() {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) redirect("/login?next=/guru/absensi/pengaturan");
  if (user.role === "ADMIN") redirect("/admin/presensi");

  const [setting, locations] = await Promise.all([
    prisma.attendanceSetting.findUnique({ where: { id: "default" } }),
    prisma.attendanceLocation.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/guru/absensi"
          className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft size={15} /> Kembali ke Presensi
        </Link>
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-blue-700">Presensi Lapangan</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Pengaturan Presensi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur metode bawaan dan daftar tempat kegiatan sebelum membuka sesi presensi.
        </p>
      </div>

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
    </div>
  );
}
