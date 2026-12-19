import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getQuizRanking } from "@/lib/quiz-ranking";
import QuizLeaderboard from "@/components/QuizLeaderboard";

export const dynamic = "force-dynamic";

export default async function GuruQuizRankingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole(["GURU", "ADMIN"]);
  if (!user) redirect("/login");

  const { id } = await params;
  if (user.role === "GURU") {
    const owner = await prisma.quiz.findUnique({ where: { id }, select: { teacherId: true } });
    if (!owner) notFound();
    if (owner.teacherId !== user.id) redirect("/guru/kuis");
  }
  const data = await getQuizRanking(id, { currentUserId: user.id, maskNames: false });
  if (!data) notFound();

  return (
    <QuizLeaderboard
      data={data}
      backHref="/guru/kuis"
      backLabel="Kelola kuis"
      showStudentBanner={false}
      showExportExcel
      showFocusNotes
    />
  );
}
