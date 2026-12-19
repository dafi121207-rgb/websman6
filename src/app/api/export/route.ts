import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { formatFocusSummary, parseFocusEvents } from "@/lib/quiz-focus";

function toCsv(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const raw = String(cell ?? "");
          const safe = /^[=+@\t\r]/.test(raw) ? "'" + raw : raw;
          return /[";,\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
        })
        .join(";")
    )
    .join("\n");
}

export async function GET(req: NextRequest) {
  const session = await requireRole(["GURU", "ADMIN"]);
  if (!session) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const type = req.nextUrl.searchParams.get("type") ?? "nilai";
  const kelasFilter = req.nextUrl.searchParams.get("kelas")?.trim() || null;

  if (type === "absensi") {
    const includeCoords =
      session.role === "ADMIN" && req.nextUrl.searchParams.get("includeCoords") === "1";

    const sessions = await prisma.attendanceSession.findMany({
      where: {
        ...(session.role === "GURU"
          ? { OR: [{ teacherId: session.id }, { teacherId: null }] }
          : {}),
        ...(kelasFilter ? { kelas: kelasFilter } : {}),
      },
      include: {
        attendances: {
          include: { user: { select: { name: true, kelas: true } } },
        },
      },
      orderBy: { date: "desc" },
    });

    const header = includeCoords
      ? ["Judul Sesi", "Kelas", "Nama Siswa", "Status", "Waktu Check-In", "Lat", "Lng"]
      : ["Judul Sesi", "Kelas", "Nama Siswa", "Status", "Waktu Check-In"];
    const rows: string[][] = [header];

    for (const s of sessions) {
      for (const a of s.attendances) {
        const row = [
          s.title,
          s.kelas,
          a.user.name,
          a.status,
          new Date(a.createdAt).toLocaleString("id-ID"),
        ];
        if (includeCoords) {
          row.push(String(a.userLat ?? ""), String(a.userLng ?? ""));
        }
        rows.push(row);
      }
    }
    const csv = "\uFEFF" + toCsv(rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rekap-absensi-pjok.csv"',
        "Cache-Control": "no-store",
      },
    });
  }

  // default: nilai (kuis + tugas)
  const [attempts, submissions] = await Promise.all([
    prisma.quizAttempt.findMany({
      where: {
        ...(session.role === "GURU" ? { quiz: { teacherId: session.id } } : {}),
        ...(kelasFilter ? { user: { kelas: kelasFilter } } : {}),
      },
      include: {
        quiz: { select: { title: true } },
        user: { select: { id: true, name: true, kelas: true } },
      },
    }),
    prisma.submission.findMany({
      where: {
        ...(session.role === "GURU"
          ? { assignment: { OR: [{ teacherId: session.id }, { teacherId: null }] } }
          : {}),
        ...(kelasFilter ? { user: { kelas: kelasFilter } } : {}),
      },
      include: {
        assignment: { select: { title: true } },
        user: { select: { id: true, name: true, kelas: true } },
      },
    }),
  ]);

  const studentsById = new Map<string, { id: string; name: string; kelas: string | null }>();
  const attemptsByUser = new Map<string, typeof attempts>();
  for (const a of attempts) {
    studentsById.set(a.user.id, a.user);
    const list = attemptsByUser.get(a.user.id) ?? [];
    list.push(a);
    attemptsByUser.set(a.user.id, list);
  }
  const submissionsByUser = new Map<string, typeof submissions>();
  for (const s of submissions) {
    studentsById.set(s.user.id, s.user);
    const list = submissionsByUser.get(s.user.id) ?? [];
    list.push(s);
    submissionsByUser.set(s.user.id, list);
  }

  const users = [...studentsById.values()].sort((a, b) => {
    const k = (a.kelas ?? "").localeCompare(b.kelas ?? "", "id");
    return k !== 0 ? k : a.name.localeCompare(b.name, "id");
  });

  const rows: string[][] = [["Nama Siswa", "Kelas", "Jenis", "Tugas/Kuis", "Nilai/Skor", "Status", "Catatan Kuis"]];
  for (const u of users) {
    for (const a of attemptsByUser.get(u.id) ?? []) {
      const note =
        a.tabSwitchCount > 0
          ? formatFocusSummary(a.tabSwitchCount, parseFocusEvents(a.focusEvents))
          : "-";
      rows.push([u.name, u.kelas ?? "", "Kuis", a.quiz.title, String(a.score), a.isPassed ? "LULUS" : "GAGAL", note]);
    }
    for (const s of submissionsByUser.get(u.id) ?? []) {
      rows.push([
        u.name,
        u.kelas ?? "",
        "Tugas Praktik",
        s.assignment.title,
        String(s.score ?? "-"),
        s.status,
        "-",
      ]);
    }
  }
  return new NextResponse("\uFEFF" + toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rekap-nilai-pjok.csv"',
      "Cache-Control": "no-store",
    },
  });
}
