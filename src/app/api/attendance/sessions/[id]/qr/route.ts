import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { createQrToken } from "@/lib/attendance";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const { id } = await ctx.params;
  const session = await prisma.attendanceSession.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "Sesi presensi tidak ditemukan." }, { status: 404 });
  if (session.mode !== "QR") {
    return NextResponse.json({ error: "Sesi ini tidak memakai presensi QR." }, { status: 400 });
  }
  if (!session.isOpen) {
    return NextResponse.json({ error: "Sesi presensi sedang ditutup." }, { status: 409 });
  }
  if (session.deadline && Date.now() >= session.deadline.getTime()) {
    return NextResponse.json(
      { error: "Tenggat presensi sudah lewat. Perpanjang tenggat untuk menampilkan QR." },
      { status: 409 },
    );
  }
  if (!session.qrSecret) {
    return NextResponse.json(
      { error: "QR sesi belum siap. Buat ulang sesi dengan mode QR." },
      { status: 409 },
    );
  }

  const qr = createQrToken(session.id, session.qrSecret);
  return NextResponse.json(
    { ...qr, sessionId: session.id, deadline: session.deadline },
    { headers: { "Cache-Control": "no-store" } },
  );
}
