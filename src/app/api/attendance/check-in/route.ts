import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { distanceMeters, FIELD_LAT, FIELD_LNG, isValidLatitude, isValidLongitude, validRadius } from "@/lib/school";
import { sameClass } from "@/lib/attendance-shared";
import { z } from "zod";
import { assertMediaObjectExists } from "@/lib/supabase-storage";

const CheckInSchema = z.object({
  sessionId: z.string().min(1),
  userLat: z.number().finite().min(-90).max(90),
  userLng: z.number().finite().min(-180).max(180),
  storagePath: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const siswa = await requireRole(["SISWA"]);
  if (!siswa) return NextResponse.json({ error: "Akses hanya untuk Siswa" }, { status: 403 });

  let body;
  try {
    body = CheckInSchema.parse(await req.json());
  } catch {
    return NextResponse.json(
      { error: "Data tidak valid. Pastikan foto selfie & lokasi berhasil diambil." },
      { status: 400 }
    );
  }

  const session = await prisma.attendanceSession.findUnique({
    where: { id: body.sessionId },
  });
  if (!session) return NextResponse.json({ error: "Sesi absensi tidak ditemukan" }, { status: 404 });
  if (!session.isOpen) {
    return NextResponse.json({ error: "Sesi absensi masih ditutup oleh guru." }, { status: 409 });
  }
  if (session.mode === "QR") {
    return NextResponse.json(
      { error: "Sesi ini memakai presensi QR. Scan QR yang ditampilkan guru." },
      { status: 409 },
    );
  }
  if (session.deadline && Date.now() >= session.deadline.getTime()) {
    return NextResponse.json({ error: "Tenggat presensi sudah lewat." }, { status: 409 });
  }
  if (!sameClass(session.kelas, siswa.kelas)) {
    return NextResponse.json(
      { error: `Sesi ini hanya untuk kelas ${session.kelas} (kamu ${siswa.kelas ?? "-"}).` },
      { status: 403 }
    );
  }

  // FR-401: geofence validation
  const targetLat = isValidLatitude(session.targetLat) ? session.targetLat : FIELD_LAT;
  const targetLng = isValidLongitude(session.targetLng) ? session.targetLng : FIELD_LNG;
  const radius = validRadius(session.maxRadiusMeters);
  const dist = distanceMeters(body.userLat, body.userLng, targetLat, targetLng);

  if (!Number.isFinite(dist) || dist > radius) {
    const jarak = Number.isFinite(dist) ? `${(dist / 1000).toFixed(2)} km` : "tidak diketahui";
    return NextResponse.json(
      {
        error: `Lokasi Anda di luar jangkauan ${session.locationName ?? "lokasi kegiatan"}.`,
        detail: `Jarak Anda ${jarak} dari titik lokasi (maksimal ${Math.round(radius)} m).`,
        distance: Number.isFinite(dist) ? dist : null,
      },
      { status: 422 }
    );
  }

  const existing = await prisma.attendance.findUnique({
    where: { sessionId_userId: { sessionId: body.sessionId, userId: siswa.id } },
  });
  if (existing) {
    return NextResponse.json({ error: "Anda sudah check-in pada sesi ini." }, { status: 409 });
  }

  try {
    await assertMediaObjectExists(body.storagePath, `attendance/${siswa.id}/`);
  } catch (error) {
    console.error("Validasi foto presensi gagal:", error);
    return NextResponse.json(
      { error: "Foto selfie tidak ditemukan atau belum selesai diunggah." },
      { status: 400 },
    );
  }

  try {
    const attendance = await prisma.attendance.create({
      data: {
        sessionId: body.sessionId,
        userId: siswa.id,
        status: "HADIR",
        method: "GPS",
        photoProof: `storage://school-media/${body.storagePath}`,
        userLat: body.userLat,
        userLng: body.userLng,
      },
    });

    return NextResponse.json({
      ok: true,
      attendance,
      distance: dist,
      message: "Presensi berhasil! Status kamu: HADIR",
    });
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "P2002") {
      return NextResponse.json({ error: "Anda sudah check-in pada sesi ini." }, { status: 409 });
    }
    throw error;
  }
}
