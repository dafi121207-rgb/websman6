import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

const PatchSubmissionSchema = z.object({
  score: z.number().finite().min(0).max(100).nullable().optional(),
  status: z.enum(["PENDING", "GRADED", "REJECTED"]).optional(),
});

function canManageSubmission(
  session: { id: string; role: "ADMIN" | "GURU" | "SISWA" },
  teacherId: string | null,
) {
  return session.role === "ADMIN" || teacherId === null || teacherId === session.id;
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const session = await requireRole(["GURU", "ADMIN"]);
  if (!session) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const parsed = PatchSubmissionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Status atau nilai tidak valid (nilai 0-100)." },
      { status: 400 },
    );
  }

  const { id } = await ctx.params;
  const existing = await prisma.submission.findUnique({
    where: { id },
    select: { id: true, assignment: { select: { teacherId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Kiriman tugas tidak ditemukan." }, { status: 404 });
  }
  if (!canManageSubmission(session, existing.assignment.teacherId)) {
    return NextResponse.json(
      { error: "Akses ditolak: tugas ini milik guru lain." },
      { status: 403 },
    );
  }

  const data: { score?: number | null; status?: string } = {};
  if (parsed.data.score !== undefined) data.score = parsed.data.score;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;

  const submission = await prisma.submission.update({
    where: { id },
    data,
  });
  return NextResponse.json({ submission });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const session = await requireRole(["GURU", "ADMIN"]);
  if (!session) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const { id } = await ctx.params;
  const existing = await prisma.submission.findUnique({
    where: { id },
    select: { id: true, assignment: { select: { teacherId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Kiriman tugas tidak ditemukan." }, { status: 404 });
  }
  if (!canManageSubmission(session, existing.assignment.teacherId)) {
    return NextResponse.json(
      { error: "Akses ditolak: tugas ini milik guru lain." },
      { status: 403 },
    );
  }

  await prisma.submission.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
