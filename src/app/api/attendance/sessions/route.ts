import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { signMediaReferences } from "@/lib/supabase-storage";
import { FIELD_RADIUS } from "@/lib/school";
import { generateQrSecret, withoutQrSecret } from "@/lib/attendance";

const CreateSessionSchema = z
  .object({
    title: z.string().trim().min(1, "Judul sesi wajib diisi.").max(160, "Judul sesi maksimal 160 karakter."),
    kelas: z.string().trim().min(1, "Kelas wajib diisi.").max(30, "Nama kelas maksimal 30 karakter."),
    isOpen: z.boolean().optional(),
    mode: z.enum(["GPS", "QR"]).optional(),
    deadline: z.string().nullable().optional(),
    locationName: z.string().trim().max(120, "Nama tempat maksimal 120 karakter.").nullable().optional(),
    targetLat: z.number().finite().min(-90, "Lintang tidak valid.").max(90, "Lintang tidak valid.").nullable().optional(),
    targetLng: z.number().finite().min(-180, "Bujur tidak valid.").max(180, "Bujur tidak valid.").nullable().optional(),
    maxRadiusMeters: z.number().finite().min(10).max(5000).optional(),
  })
  .refine(
    (data) => (data.targetLat == null) === (data.targetLng == null),
    { message: "Koordinat lintang dan bujur harus diisi berpasangan.", path: ["targetLat"] },
  );

export async function GET() {
  const session = await requireRole(["SISWA", "GURU", "ADMIN"]);
  if (!session) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  if (session.role === "SISWA") {
    const sessions = await prisma.attendanceSession.findMany({
      where: { kelas: session.kelas ?? "___none___" },
      orderBy: { date: "desc" },
      take: 20,
      include: {
        attendances: { where: { userId: session.id }, select: { status: true, id: true } },
      },
    });
    return NextResponse.json({ sessions: sessions.map(withoutQrSecret), myKelas: session.kelas });
  }

  const sessions = await prisma.attendanceSession.findMany({
    where:
      session.role === "GURU"
        ? { OR: [{ teacherId: session.id }, { teacherId: null }] }
        : undefined,
    orderBy: { date: "desc" },
    take: 50,
    include: {
      attendances: {
        select: {
          id: true,
          status: true,
          method: true,
          userId: true,
          photoProof: true,
          userLat: true,
          userLng: true,
        },
      },
    },
  });
  const photoUrls = await signMediaReferences(
    sessions.flatMap((attendanceSession) =>
      attendanceSession.attendances.map((attendance) => attendance.photoProof),
    ),
  );
  let photoIndex = 0;
  return NextResponse.json({
    sessions: sessions.map((attendanceSession) => ({
      ...withoutQrSecret(attendanceSession),
      attendances: attendanceSession.attendances.map((attendance) => ({
        ...attendance,
        photoProof: photoUrls[photoIndex++],
      })),
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await requireRole(["GURU"]);
  if (!user) return NextResponse.json({ error: "Akses hanya untuk Guru" }, { status: 403 });

  const parsed = CreateSessionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data sesi tidak valid." },
      { status: 400 },
    );
  }
  const body = parsed.data;

  let deadline: Date;
  if (body.deadline) {
    deadline = new Date(body.deadline);
    if (Number.isNaN(deadline.getTime())) {
      return NextResponse.json({ error: "Format tenggat waktu tidak valid." }, { status: 400 });
    }
    if (deadline.getTime() <= Date.now()) {
      return NextResponse.json({ error: "Tenggat waktu harus di masa depan." }, { status: 400 });
    }
  } else {
    deadline = new Date(Date.now() + 30 * 60 * 1000);
  }

  const mode =
    body.mode ??
    (
      await prisma.attendanceSetting.findUnique({
        where: { id: "default" },
        select: { defaultMode: true },
      })
    )?.defaultMode ??
    "GPS";

  const hasCoordinates = body.targetLat != null && body.targetLng != null;
  if (mode === "GPS" && !hasCoordinates) {
    return NextResponse.json(
      { error: "Pilih tempat kegiatan untuk presensi koordinat." },
      { status: 400 },
    );
  }

  const session = await prisma.attendanceSession.create({
    data: {
      teacherId: user.id,
      title: body.title,
      kelas: body.kelas,
      isOpen: body.isOpen ?? true,
      mode,
      deadline,
      locationName: body.locationName?.trim() || null,
      qrSecret: mode === "QR" ? generateQrSecret() : null,
      targetLat: hasCoordinates ? body.targetLat : null,
      targetLng: hasCoordinates ? body.targetLng : null,
      maxRadiusMeters: body.maxRadiusMeters ?? FIELD_RADIUS,
    },
  });
  return NextResponse.json({ session: withoutQrSecret(session) }, { status: 201 });
}
