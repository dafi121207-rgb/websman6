import prisma from "@/lib/prisma";
import { parseFocusEvents, type QuizFocusEvent } from "@/lib/quiz-focus";

export type QuizRankingEntry = {
  id: string;
  userId: string;
  rank: number;
  displayName: string;
  kelas: string | null;
  score: number;
  durationSeconds: number | null;
  isPassed: boolean;
  createdAtIso: string;
  isCurrentUser: boolean;
  tabSwitchCount?: number;
  focusEvents?: QuizFocusEvent[];
};

export type QuizRankingData = {
  quiz: {
    id: string;
    title: string;
    moduleTitle: string;
    passScore: number;
    durationMin: number;
  };
  entries: QuizRankingEntry[];
};

export function formatQuizDuration(seconds: number | null): string {
  if (seconds === null) return "Belum tercatat";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} dtk`;
  return `${minutes} mnt ${String(rest).padStart(2, "0")} dtk`;
}

export function maskStudentName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word, index) => (index === 0 ? word : `${word[0]}.`))
    .join(" ");
}

export async function getQuizRanking(
  quizId: string,
  options: { currentUserId: string; maskNames: boolean }
): Promise<QuizRankingData | null> {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: {
      id: true,
      title: true,
      passScore: true,
      durationMin: true,
      module: { select: { title: true } },
    },
  });

  if (!quiz) return null;

  const rawRows = await prisma.quizAttempt.findMany({
    where: { quizId },
    orderBy: [{ score: "desc" }, { createdAt: "asc" }],
    include: { user: { select: { name: true, kelas: true } } },
  });

  const sorted = [...rawRows].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const durA = a.durationSeconds ?? Number.MAX_SAFE_INTEGER;
    const durB = b.durationSeconds ?? Number.MAX_SAFE_INTEGER;
    if (durA !== durB) return durA - durB;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  let rank = 0;
  const entries: QuizRankingEntry[] = sorted.map((row, index) => {
    if (
      index === 0 ||
      sorted[index - 1].score !== row.score ||
      sorted[index - 1].durationSeconds !== row.durationSeconds
    ) {
      rank = index + 1;
    }
    const isCurrentUser = row.userId === options.currentUserId;
    const shouldMask = options.maskNames && !isCurrentUser;
    return {
      id: row.id,
      userId: row.userId,
      rank,
      displayName: shouldMask ? maskStudentName(row.user.name) : row.user.name,
      kelas: options.maskNames ? null : row.user.kelas,
      score: row.score,
      durationSeconds: row.durationSeconds,
      isPassed: row.isPassed,
      createdAtIso: row.createdAt.toISOString(),
      isCurrentUser,
      ...(options.maskNames
        ? {}
        : {
            tabSwitchCount: row.tabSwitchCount,
            focusEvents: parseFocusEvents(row.focusEvents),
          }),
    };
  });

  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      moduleTitle: quiz.module?.title ?? "PJOK",
      passScore: quiz.passScore,
      durationMin: quiz.durationMin,
    },
    entries,
  };
}
