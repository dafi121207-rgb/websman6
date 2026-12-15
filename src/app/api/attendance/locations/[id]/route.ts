import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { LocationSchema } from "@/lib/attendance-location";

type Ctx = { params: Promise<{ id: string }> };

const UpdateLocationSchema = LocationSchema.partial().refine(
  (data) => Object.values(data).some((value) => value !== undefined),
  { message: "Tidak ada perubahan untuk disimpan." },
);

function isNotFound(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "P2025";
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const parsed = UpdateLocationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tempat tidak valid." },
      { status: 400 },
    );
  }

  const { id } = await ctx.params;
  try {
    const location = await prisma.attendanceLocation.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ location });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Tempat tidak ditemukan." }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const { id } = await ctx.params;
  try {
    await prisma.attendanceLocation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Tempat tidak ditemukan." }, { status: 404 });
    }
    throw error;
  }
}
