import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  assertMediaObjectExists,
  signMediaReferences,
} from "@/lib/supabase-storage";

const SubmissionSchema = z.object({
  assignmentId: z.string().min(1),
  storagePath: z.string().min(1),
  notes: z.string().max(2000).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const session = await requireRole(["SISWA"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya siswa dapat mengumpulkan tugas." },
      { status: 403 },
    );
  }

  const parsed = SubmissionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "ID tugas, file unggahan, dan catatan yang valid wajib diisi." },
      { status: 400 },
    );
  }
  const { assignmentId, storagePath, notes } = parsed.data;
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    select: { id: true, dueDate: true },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }
  if (Date.now() > assignment.dueDate.getTime()) {
    return NextResponse.json(
      { error: "Tenggat pengumpulan tugas sudah berakhir." },
      { status: 403 },
    );
  }

  const existing = await prisma.submission.findUnique({
    where: { assignmentId_userId: { assignmentId, userId: session.id } },
    select: { id: true, status: true },
  });
  if (existing && existing.status !== "REJECTED") {
    return NextResponse.json(
      { error: "Kamu sudah mengumpulkan tugas ini." },
      { status: 409 },
    );
  }

  try {
    await assertMediaObjectExists(storagePath, `submissions/${session.id}/`);
  } catch (error) {
    console.error("Validasi media tugas gagal:", error);
    return NextResponse.json(
      { error: "File tugas tidak ditemukan atau belum selesai diunggah." },
      { status: 400 },
    );
  }

  const mediaUrl = `storage://school-media/${storagePath}`;
  if (existing) {
    const submission = await prisma.submission.update({
      where: { id: existing.id },
      data: {
        mediaUrl,
        notes: notes || null,
        status: "PENDING",
        score: null,
        createdAt: new Date(),
      },
    });
    return NextResponse.json({ submission });
  }

  try {
    const submission = await prisma.submission.create({
      data: {
        assignmentId,
        userId: session.id,
        mediaUrl,
        notes: notes || null,
        status: "PENDING",
      },
    });
    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Kamu sudah mengumpulkan tugas ini." },
        { status: 409 },
      );
    }
    throw error;
  }
}

export async function GET() {
  const session = await requireRole(["GURU", "ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  // Tugas lama sebelum kolom teacherId ditambahkan (null) tetap dapat diakses guru.
  const submissions = await prisma.submission.findMany({
    where:
      session.role === "GURU"
        ? { assignment: { OR: [{ teacherId: session.id }, { teacherId: null }] } }
        : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, kelas: true } },
      assignment: { select: { title: true } },
    },
  });
  const mediaUrls = await signMediaReferences(
    submissions.map((submission) => submission.mediaUrl),
  );
  return NextResponse.json({
    submissions: submissions.map((submission, index) => ({
      ...submission,
      mediaUrl: mediaUrls[index],
    })),
  });
}
