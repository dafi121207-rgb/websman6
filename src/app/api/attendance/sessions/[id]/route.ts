import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { generateQrSecret, withoutQrSecret } from "@/lib/attendance";

type Ctx = { params: Promise<{ id: string }> };

const UpdateSessionSchema = z
  .object({
    isOpen: z.boolean().optional(),
    mode: z.enum(["GPS", "QR"]).optional(),
    deadline: z.string().nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Tidak ada perubahan untuk disimpan.",
  });

function isNotFound(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "P2025";
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const parsed = UpdateSessionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data sesi tidak valid." },
      { status: 400 },
    );
  }

  const { id } = await ctx.params;
  const existing = await prisma.attendanceSession.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Sesi presensi tidak ditemukan." }, { status: 404 });

  const data: { isOpen?: boolean; mode?: string; deadline?: Date | null; qrSecret?: string | null } = {};
  if (parsed.data.isOpen !== undefined) data.isOpen = parsed.data.isOpen;
  if (parsed.data.deadline !== undefined) {
    if (parsed.data.deadline === null) {
      data.deadline = null;
    } else {
      const deadline = new Date(parsed.data.deadline);
      if (Number.isNaN(deadline.getTime())) {
        return NextResponse.json({ error: "Format tenggat waktu tidak valid." }, { status: 400 });
      }
      if (deadline.getTime() <= Date.now()) {
        return NextResponse.json({ error: "Tenggat waktu harus di masa depan." }, { status: 400 });
      }
      data.deadline = deadline;
    }
  }
  if (parsed.data.mode !== undefined) {
    data.mode = parsed.data.mode;
    if (parsed.data.mode === "QR" && (existing.mode !== "QR" || !existing.qrSecret)) {
      data.qrSecret = generateQrSecret();
    }
  }

  try {
    const session = await prisma.attendanceSession.update({ where: { id }, data });
    return NextResponse.json({ session: withoutQrSecret(session) });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Sesi presensi tidak ditemukan." }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const { id } = await ctx.params;
  try {
    await prisma.attendanceSession.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Sesi presensi tidak ditemukan." }, { status: 404 });
    }
    throw error;
  }
}
