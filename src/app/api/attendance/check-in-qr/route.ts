import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { sameClass } from "@/lib/attendance-shared";
import { verifyQrToken } from "@/lib/attendance";

const CheckInQrSchema = z.object({
  sessionId: z.string().min(1),
  token: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  const siswa = await requireRole(["SISWA"]);
  if (!siswa) return NextResponse.json({ error: "Akses hanya untuk Siswa" }, { status: 403 });

  const parsed = CheckInQrSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "QR tidak valid. Scan ulang QR yang ditampilkan guru." },
      { status: 400 },
    );
  }
  const { sessionId, token } = parsed.data;

  const session = await prisma.attendanceSession.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "Sesi absensi tidak ditemukan." }, { status: 404 });
  if (session.mode !== "QR") {
    return NextResponse.json({ error: "Sesi ini tidak memakai presensi QR." }, { status: 409 });
  }
  if (!session.isOpen) {
    return NextResponse.json({ error: "Sesi absensi sedang ditutup oleh guru." }, { status: 409 });
  }
  if (session.deadline && Date.now() >= session.deadline.getTime()) {
    return NextResponse.json({ error: "Tenggat presensi sudah lewat." }, { status: 409 });
  }
  if (!sameClass(session.kelas, siswa.kelas)) {
    return NextResponse.json(
      { error: `Sesi ini hanya untuk kelas ${session.kelas} (kamu ${siswa.kelas ?? "-"}).` },
      { status: 403 },
    );
  }
  if (!session.qrSecret) {
    return NextResponse.json(
      { error: "QR sesi belum siap. Minta guru memperbarui sesi." },
      { status: 409 },
    );
  }

  const existing = await prisma.attendance.findUnique({
    where: { sessionId_userId: { sessionId, userId: siswa.id } },
  });
  if (existing) {
    return NextResponse.json({ error: "Anda sudah check-in pada sesi ini." }, { status: 409 });
  }

  if (!verifyQrToken(session.id, session.qrSecret, token)) {
    return NextResponse.json(
      { error: "QR sudah kedaluwarsa atau tidak valid. Scan ulang QR terbaru dari guru." },
      { status: 409 },
    );
  }

  try {
    const attendance = await prisma.attendance.create({
      data: {
        sessionId,
        userId: siswa.id,
        status: "HADIR",
        method: "QR",
        photoProof: null,
        userLat: null,
        userLng: null,
      },
    });

    return NextResponse.json({
      ok: true,
      attendance,
      message: "Presensi QR berhasil! Status kamu: HADIR",
    });
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "P2002") {
      return NextResponse.json({ error: "Anda sudah check-in pada sesi ini." }, { status: 409 });
    }
    throw error;
  }
}
