import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { LocationSchema } from "@/lib/attendance-location";

export async function GET() {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const locations = await prisma.attendanceLocation.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ locations });
}

export async function POST(req: NextRequest) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const parsed = LocationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tempat tidak valid." },
      { status: 400 },
    );
  }

  const location = await prisma.attendanceLocation.create({ data: parsed.data });
  return NextResponse.json({ location }, { status: 201 });
}
