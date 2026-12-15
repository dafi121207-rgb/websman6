import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { normalizeAttendanceMode } from "@/lib/attendance-shared";

const SettingsSchema = z.object({
  defaultMode: z.enum(["GPS", "QR"]),
});

export async function GET() {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const [setting, locations] = await Promise.all([
    prisma.attendanceSetting.findUnique({ where: { id: "default" } }),
    prisma.attendanceLocation.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return NextResponse.json({
    defaultMode: normalizeAttendanceMode(setting?.defaultMode),
    locations,
  });
}

export async function PUT(req: NextRequest) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const parsed = SettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Metode presensi tidak valid." }, { status: 400 });
  }

  const setting = await prisma.attendanceSetting.upsert({
    where: { id: "default" },
    update: { defaultMode: parsed.data.defaultMode },
    create: { id: "default", defaultMode: parsed.data.defaultMode },
  });

  return NextResponse.json({ defaultMode: setting.defaultMode });
}
