import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { formatFocusSummary } from "@/lib/quiz-focus";
import { formatQuizDuration, getQuizRanking } from "@/lib/quiz-ranking";

type Ctx = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function GET(req: NextRequest, ctx: Ctx) {
  const session = await requireRole(["GURU", "ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await ctx.params;
  if (session.role === "GURU") {
    const owner = await prisma.quiz.findUnique({ where: { id }, select: { teacherId: true } });
    if (!owner) return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    if (owner.teacherId !== session.id) {
      return NextResponse.json({ error: "Akses ditolak: kuis ini milik guru lain." }, { status: 403 });
    }
  }
  const scope = req.nextUrl.searchParams.get("scope") === "top10" ? "top10" : "all";
  const data = await getQuizRanking(id, { currentUserId: session.id, maskNames: false });
  if (!data) {
    return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
  }

  const rows = scope === "top10" ? data.entries.filter((e) => e.rank <= 10) : data.entries;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "PJOK SMAN 6 Garut";
  const sheet = workbook.addWorksheet(scope === "top10" ? "Top 10 Ranking" : "Semua Ranking");

  sheet.columns = [
    { header: "Peringkat", key: "rank", width: 12 },
    { header: "Nama Siswa", key: "name", width: 28 },
    { header: "Kelas", key: "kelas", width: 14 },
    { header: "Skor", key: "score", width: 10 },
    { header: "Status", key: "status", width: 12 },
    { header: "Waktu Pengerjaan", key: "duration", width: 18 },
    { header: "Durasi (Detik)", key: "durationSeconds", width: 16 },
    { header: "Keluar Tab (Kali)", key: "tabSwitchCount", width: 18 },
    { header: "Catatan Keluar Tab", key: "focusNote", width: 42 },
    { header: "Tanggal Selesai", key: "submittedAt", width: 22 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF17324D" },
  };

  for (const entry of rows) {
    sheet.addRow({
      rank: entry.rank,
      name: entry.displayName,
      kelas: entry.kelas ?? "-",
      score: entry.score,
      status: entry.isPassed ? "LULUS" : "GAGAL",
      duration: formatQuizDuration(entry.durationSeconds),
      durationSeconds: entry.durationSeconds ?? "",
      tabSwitchCount: entry.tabSwitchCount ?? 0,
      focusNote: formatFocusSummary(entry.tabSwitchCount ?? 0, entry.focusEvents ?? []),
      submittedAt: new Date(entry.createdAtIso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer as ArrayBuffer);
  const safeSlug =
    data.quiz.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "kuis";
  const filename = `ranking-${safeSlug}-${scope}.xlsx`;

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
