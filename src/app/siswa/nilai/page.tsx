import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Badge, DoubleBezel } from "@/components/ui";
import { DashboardIntro, DashboardStats } from "@/components/DashboardIntro";
import { EmptyState } from "@/components/PageStates";

export const dynamic = "force-dynamic";

function formatDate(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1).replace(".", ",");
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export default async function SiswaNilaiPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/siswa/nilai");
  if (session.role !== "SISWA") redirect(`/${session.role.toLowerCase()}`);

  const [quizzes, assignments] = await Promise.all([
    prisma.quiz.findMany({
      orderBy: { title: "asc" },
      include: {
        module: { select: { title: true, category: true } },
        attempts: { where: { userId: session.id } },
      },
    }),
    prisma.assignment.findMany({
      orderBy: { dueDate: "desc" },
      include: {
        module: { select: { title: true } },
        submissions: {
          where: { userId: session.id },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);

  const quizAttempts = quizzes.flatMap((quiz) => quiz.attempts);
  const quizAverage = average(quizAttempts.map((attempt) => attempt.score));
  const quizPassed = quizAttempts.filter((attempt) => attempt.isPassed).length;

  const taskSubmissions = assignments.flatMap((assignment) => assignment.submissions);
  const gradedScores = taskSubmissions
    .filter((submission) => submission.status === "GRADED" && submission.score != null)
    .map((submission) => submission.score as number);
  const taskAverage = average(gradedScores);
  const submittedTaskCount = taskSubmissions.length;

  const stats = [
    {
      label: "Rata-rata Kuis",
      value: quizAverage == null ? "-" : formatScore(Math.round(quizAverage * 10) / 10),
      href: "/siswa/kuis",
    },
    {
      label: "Kuis Lulus",
      value: `${quizPassed}/${quizAttempts.length}`,
      href: "/siswa/kuis",
    },
    {
      label: "Rata-rata Tugas",
      value: taskAverage == null ? "-" : formatScore(Math.round(taskAverage * 10) / 10),
      href: "/siswa/tugas",
    },
    {
      label: "Tugas Terkumpul",
      value: `${submittedTaskCount}/${assignments.length}`,
      href: "/siswa/tugas",
    },
  ];

  return (
    <div className="space-y-7">
      <DashboardIntro
        eyebrow={`PJOK / Kelas ${session.kelas ?? "-"}`}
        title="Rekap nilai belajarmu."
        description="Lihat nilai kuis, status tugas praktik, dan catatan yang tercatat untuk akunmu."
        href="/siswa/kuis"
        action="Kerjakan kuis"
      />

      <DashboardStats items={stats} />

      <DoubleBezel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-extrabold tracking-tight text-slate-900">Nilai Kuis</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Nilai dari kuis yang sudah kamu kerjakan, lengkap dengan status kelulusan.
            </p>
          </div>
          <Link
            href="/siswa/kuis"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
          >
            Daftar kuis <ArrowUpRight size={14} />
          </Link>
        </div>

        {quizzes.length === 0 ? (
          <EmptyState
            title="Belum ada kuis"
            description="Nilai kuis akan muncul di sini setelah guru menambahkan kuis dan kamu mengerjakannya."
            href="/siswa/kuis"
            action="Lihat halaman kuis"
          />
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {quizzes.map((quiz) => {
              const attempt = quiz.attempts[0];
              return (
                <div
                  key={quiz.id}
                  className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold leading-snug text-slate-800">{quiz.title}</p>
                      {attempt ? (
                        <Badge tone={attempt.isPassed ? "emerald" : "rose"}>
                          {attempt.isPassed ? "Lulus" : "Belum lulus"}
                        </Badge>
                      ) : (
                        <Badge tone="slate">Belum dikerjakan</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {quiz.module?.title ?? "-"} · {quiz.module?.category ?? "-"} · KKM {quiz.passScore}
                    </p>
                    {attempt && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Dikerjakan {formatDate(attempt.createdAt)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
                    {attempt ? (
                      <>
                        <span
                          className={`text-2xl font-extrabold tabular-nums ${
                            attempt.isPassed ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {formatScore(attempt.score)}
                        </span>
                        <Link
                          href={`/siswa/kuis/${quiz.id}/hasil`}
                          className="inline-flex min-h-10 items-center text-xs font-bold text-blue-700 hover:underline"
                        >
                          Lihat hasil
                        </Link>
                      </>
                    ) : (
                      <Link
                        href={`/siswa/kuis/${quiz.id}`}
                        className="inline-flex min-h-10 items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                      >
                        Kerjakan <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DoubleBezel>

      <DoubleBezel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-extrabold tracking-tight text-slate-900">Nilai Tugas Praktik</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Status pengumpulan, nilai, dan catatan untuk setiap tugas praktik.
            </p>
          </div>
          <Link
            href="/siswa/tugas"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
          >
            Daftar tugas <ArrowUpRight size={14} />
          </Link>
        </div>

        {assignments.length === 0 ? (
          <EmptyState
            title="Belum ada tugas praktik"
            description="Nilai tugas akan muncul di sini setelah guru memberikan tugas praktik."
            href="/siswa/tugas"
            action="Lihat halaman tugas"
          />
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {assignments.map((assignment) => {
              const submission = assignment.submissions[0];
              const isPastDue = assignment.dueDate.getTime() < Date.now();
              const statusLabel = submission
                ? submission.status === "GRADED"
                  ? "Sudah dinilai"
                  : submission.status === "REJECTED"
                  ? "Perlu revisi"
                  : "Menunggu penilaian"
                : isPastDue
                ? "Terlambat / belum dikumpulkan"
                : "Belum dikumpulkan";
              const tone = submission
                ? submission.status === "GRADED"
                  ? "emerald"
                  : submission.status === "REJECTED"
                  ? "rose"
                  : "amber"
                : "slate";
              return (
                <div
                  key={assignment.id}
                  className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold leading-snug text-slate-800">{assignment.title}</p>
                      <Badge tone={tone}>{statusLabel}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {assignment.module?.title ?? "-"} · Tenggat {formatDate(assignment.dueDate)}
                    </p>
                    {submission?.notes && (
                      <p className="mt-1.5 break-words rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-100">
                        Catatan: {submission.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
                    {submission?.status === "GRADED" && submission.score != null && (
                      <span className="text-2xl font-extrabold tabular-nums text-emerald-600">
                        {formatScore(submission.score)}
                      </span>
                    )}
                    <Link
                      href="/siswa/tugas"
                      className="inline-flex min-h-10 items-center text-xs font-bold text-blue-700 hover:underline"
                    >
                      {submission ? "Lihat tugas" : "Kumpulkan"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DoubleBezel>
    </div>
  );
}
