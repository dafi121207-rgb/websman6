import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AttendanceClient from "./AttendanceClient";

export const dynamic = "force-dynamic";

export default async function SiswaAbsensi() {
  const session = await getSession();
  if (!session) redirect("/login?next=/siswa/absensi");

  const sessions = await prisma.attendanceSession.findMany({
    where: { kelas: session.kelas ?? "___none___" },
    orderBy: { date: "desc" },
    take: 20,
    include: {
      attendances: { where: { userId: session.id }, select: { status: true, id: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
          Kelas {session.kelas ?? "-"}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">Absensi Lapangan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Presensi bisa memakai scan QR dari guru atau koordinat GPS + foto selfie. Ikuti metode dan tenggat waktu sesi yang dipilih.
        </p>
      </div>
      <AttendanceClient
        sessions={sessions.map((s) => ({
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
          already: s.attendances[0] ?? null,
        }))}
      />
    </div>
  );
}
