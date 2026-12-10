import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getQuizRanking } from "@/lib/quiz-ranking";
import QuizLeaderboard from "@/components/QuizLeaderboard";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(["SISWA"]);
  if (!user) redirect("/login");

  const { id } = await params;
  const data = await getQuizRanking(id, { currentUserId: user.id, maskNames: true });
  if (!data) notFound();

  return (
    <QuizLeaderboard
      data={data}
      backHref="/siswa/kuis"
      backLabel="Daftar kuis"
      emptyCtaHref={`/siswa/kuis/${id}`}
      emptyCtaLabel="Buka kuis"
      showStudentBanner
      showExportExcel={false}
    />
  );
}
