import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { sameClass } from "@/lib/attendance-shared";

const ManualSchema = z.object({
  sessionId: z.string().min(1, "SessionId wajib disertakan."),
  userId: z.string().min(1, "UserId wajib disertakan."),
  status: z.enum(["HADIR", "IZIN", "SAKIT", "ALPA", "UNCHECK"]).optional(),
  action: z.enum(["DELETE"]).optional(),
});

export async function POST(req: NextRequest) {
  const teacher = await requireRole(["GURU", "ADMIN"]);
  if (!teacher) {
    return NextResponse.json({ error: "Akses hanya untuk Guru / Admin" }, { status: 403 });
  }

  try {
    const parsed = ManualSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data presensi manual tidak valid." },
        { status: 400 },
      );
    }
    const { sessionId, userId, action } = parsed.data;
    const status = parsed.data.status ?? "HADIR";

    const [session, student] = await Promise.all([
      prisma.attendanceSession.findUnique({ where: { id: sessionId } }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, kelas: true, name: true },
      }),
    ]);
    if (!session) {
      return NextResponse.json({ error: "Sesi absensi tidak ditemukan." }, { status: 404 });
    }
    if (!student || student.role !== "SISWA") {
      return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
    }
    if (!sameClass(student.kelas, session.kelas)) {
      return NextResponse.json(
        { error: `Siswa ini bukan anggota kelas ${session.kelas}.` },
        { status: 403 },
      );
    }

    if (action === "DELETE" || status === "UNCHECK") {
      await prisma.attendance.deleteMany({ where: { sessionId, userId } });
      return NextResponse.json({ ok: true, message: "Presensi siswa dibatalkan" });
    }

    const attendance = await prisma.attendance.upsert({
      where: { sessionId_userId: { sessionId, userId } },
      update: { status },
      create: {
        sessionId,
        userId,
        status,
        method: "MANUAL",
        photoProof: null,
        userLat: null,
        userLng: null,
      },
      include: {
        user: { select: { id: true, name: true, kelas: true } },
      },
    });

    return NextResponse.json({
      ok: true,
      attendance: {
        id: attendance.id,
        sessionId: attendance.sessionId,
        userId: attendance.userId,
        status: attendance.status,
        method: attendance.method,
        userLat: attendance.userLat,
        userLng: attendance.userLng,
        photoProof: attendance.photoProof,
        createdAt: attendance.createdAt.toISOString(),
        userName: attendance.user.name,
        userKelas: attendance.user.kelas,
      },
      message: `Presensi siswa berhasil ditandai sebagai ${status}`,
    });
  } catch (error) {
    console.error("Error manual attendance:", error);
    return NextResponse.json({ error: "Gagal memperbarui presensi" }, { status: 500 });
  }
}
